import Capacitor
import UIKit
import UniformTypeIdentifiers

/// UIKit owns the user's selection. Only the temporary copy of a selected
/// document can cross the bridge, in chunks identified by its opaque token.
final class ChatAttachmentPicker: NSObject, UIDocumentPickerDelegate, UIAdaptivePresentationControllerDelegate {
    private let io = DispatchQueue(label: "com.willpowerlab.chat-attachments")
    private let folder = FileManager.default.temporaryDirectory.appendingPathComponent("WillpowerLabChatAttachments", isDirectory: true)
    private var pending: CAPPluginCall?
    private weak var activePicker: UIDocumentPickerViewController?

    override init() {
        super.init()
        let directory = folder
        io.async {
            let keys: Set<URLResourceKey> = [.contentModificationDateKey]
            let old = Date().addingTimeInterval(-24 * 60 * 60)
            let files = try? FileManager.default.contentsOfDirectory(at: directory, includingPropertiesForKeys: Array(keys))
            for file in files ?? [] {
                if let modified = try? file.resourceValues(forKeys: keys).contentModificationDate, modified < old {
                    try? FileManager.default.removeItem(at: file)
                }
            }
        }
    }

    func open(_ call: CAPPluginCall, from presenter: UIViewController?) {
        DispatchQueue.main.async {
            guard self.pending == nil, let presenter, presenter.viewIfLoaded?.window != nil,
                  presenter.presentedViewController == nil else {
                call.reject("The document picker is busy.", "BUSY")
                return
            }
            let picker = UIDocumentPickerViewController(forOpeningContentTypes: Self.types(for: call.getString("accept") ?? ""), asCopy: true)
            picker.delegate = self
            picker.allowsMultipleSelection = false
            self.pending = call
            self.activePicker = picker
            presenter.present(picker, animated: true)
            picker.presentationController?.delegate = self
        }
    }

    private static func types(for accept: String) -> [UTType] {
        let types = accept.lowercased().split(separator: ",").compactMap { item -> UTType? in
            let value = item.trimmingCharacters(in: .whitespacesAndNewlines)
            switch value {
            case "*/*": return .data
            case "audio/*": return .audio
            case "video/*": return .movie
            case "image/*": return .image
            case "text/*": return .text
            default:
                return value.hasPrefix(".") ? UTType(filenameExtension: String(value.dropFirst())) : UTType(mimeType: value)
            }
        }
        return types.isEmpty ? [.data] : Array(Set(types))
    }

    func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) {
        finish(controller)?.resolve(["cancelled": true])
    }

    func presentationControllerDidDismiss(_ presentationController: UIPresentationController) {
        if let picker = presentationController.presentedViewController as? UIDocumentPickerViewController {
            documentPickerWasCancelled(picker)
        }
    }

    private func finish(_ picker: UIDocumentPickerViewController) -> CAPPluginCall? {
        guard picker === activePicker else { return nil }
        defer {
            pending = nil
            activePicker = nil
        }
        return pending
    }

    func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
        guard let call = finish(controller) else { return }
        guard let source = urls.first else { call.resolve(["cancelled": true]); return }
        let scoped = source.startAccessingSecurityScopedResource()
        io.async {
            defer { if scoped { source.stopAccessingSecurityScopedResource() } }
            let token = UUID().uuidString
            let copy = self.folder.appendingPathComponent(token)
            do {
                try FileManager.default.createDirectory(at: self.folder, withIntermediateDirectories: true)
                let type = (try? source.resourceValues(forKeys: [.contentTypeKey]))?.contentType ?? UTType(filenameExtension: source.pathExtension)
                try self.storeImport(source, at: copy)
                let info = try copy.resourceValues(forKeys: [.fileSizeKey, .contentModificationDateKey, .isRegularFileKey])
                guard info.isRegularFile == true, let size = info.fileSize else { throw CocoaError(.fileReadUnknown) }
                call.resolve(["path": token, "name": source.lastPathComponent, "bytes": size,
                              "mimeType": type?.preferredMIMEType ?? "application/octet-stream",
                              "lastModified": (info.contentModificationDate ?? Date()).timeIntervalSince1970 * 1000])
            } catch {
                try? FileManager.default.removeItem(at: copy)
                call.reject("The selected file could not be opened.", "READ_FAILED")
            }
        }
    }

    private func storeImport(_ source: URL, at destination: URL) throws {
        let manager = FileManager.default
        let path = source.resolvingSymlinksInPath().standardizedFileURL.path
        let temporary = manager.temporaryDirectory.resolvingSymlinksInPath().standardizedFileURL.path
        // An imported file already in the app's private temporary directory is our copy.
        if path.hasPrefix(temporary + "/") {
            try manager.moveItem(at: source, to: destination)
            return
        }
        var coordinationError: NSError?
        var copyError: Error?
        NSFileCoordinator(filePresenter: nil).coordinate(readingItemAt: source, options: [], error: &coordinationError) { url in
            do { try manager.copyItem(at: url, to: destination) } catch { copyError = error }
        }
        if let error = coordinationError { throw error }
        if let error = copyError { throw error }
    }

    private func file(_ call: CAPPluginCall) -> URL? {
        guard let token = call.getString("path"), UUID(uuidString: token)?.uuidString == token else { return nil }
        return folder.appendingPathComponent(token)
    }

    func read(_ call: CAPPluginCall) {
        guard let url = file(call), let start = call.getInt("offset"), start >= 0,
              let length = call.getInt("length"), (1...524_288).contains(length) else {
            call.reject("Invalid file read.", "READ_FAILED")
            return
        }
        io.async {
            do {
                let handle = try FileHandle(forReadingFrom: url)
                defer { try? handle.close() }
                try handle.seek(toOffset: UInt64(start))
                let data = try handle.read(upToCount: length) ?? Data()
                call.resolve(["data": data.base64EncodedString()])
            } catch { call.reject("The selected file could not be read.", "READ_FAILED") }
        }
    }

    func release(_ call: CAPPluginCall) {
        let url = file(call)
        io.async {
            if let url { try? FileManager.default.removeItem(at: url) }
            call.resolve()
        }
    }
}
