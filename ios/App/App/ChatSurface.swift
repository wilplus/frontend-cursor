import Capacitor
import UIKit
import WebKit

// React owns the authenticated conversation and its actions. Native views exist
// only while their corresponding controls are visible in the web view.
@objc(ChatSurfacePlugin)
public final class ChatSurfacePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "ChatSurfacePlugin"
    public let jsName = "ChatSurface"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "present", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "remove", returnType: CAPPluginReturnPromise)
    ]
    private var slots: [String: UIView] = [:]
    private var navigation: NSKeyValueObservation?

    public override func load() {
        navigation = bridge?.webView?.observe(\.url, options: [.old, .new]) { [weak self] _, change in
            guard change.oldValue != change.newValue else { return }
            DispatchQueue.main.async {
                self?.slots.values.forEach { $0.removeFromSuperview() }
                self?.slots.removeAll()
            }
        }
    }

    @objc func remove(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if let id = call.getString("id") { self.slots.removeValue(forKey: id)?.removeFromSuperview() }
            call.resolve()
        }
    }

    @objc func present(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let web = self.bridge?.webView, let host = web.superview, web.window != nil,
                  let id = call.getString("id"), let kind = call.getString("kind"),
                  let rect = chatBox(call.options["box"]), let model = call.options["model"] as? [String: Any] else {
                call.reject("Chat surface unavailable"); return
            }
            let origin = web.scrollView.contentOffset
            let inset = web.scrollView.adjustedContentInset
            let documentRect = rect.offsetBy(dx: origin.x + inset.left, dy: origin.y + inset.top)
            let frame = web.scrollView.convert(documentRect, to: host)
            let action: ChatSurfaceAction = { [weak self] event, fields in
                guard let self, self.slots[id] != nil else { return }
                self.notifyListeners("action", data: fields.merging(["id": id, "action": event]) { _, new in new })
            }
            switch kind {
            case "rows":
                let table = self.slots[id] as? ChatRowsView ?? ChatRowsView(action: action)
                self.install(table, id: id, host: host)
                table.frame = frame
                table.apply(model, web: web, cssFrame: rect)
            case "editor":
                let dock = self.slots[id] as? ChatDockView ?? ChatDockView(action: action)
                self.install(dock, id: id, host: host)
                dock.place(in: host, frame: frame, cssTop: rect.minY)
                dock.apply(model)
            case "bar":
                let bar = self.slots[id] as? ChatNavigationBar ?? ChatNavigationBar(action: action)
                self.install(bar, id: id, host: host)
                bar.frame = frame
                bar.apply(model)
            case "search":
                let search = self.slots[id] as? ChatSearchBar ?? ChatSearchBar(action: action)
                self.install(search, id: id, host: host)
                search.frame = frame
                search.apply(model)
            case "mark":
                let mark = self.slots[id] as? ChatWaitMark ?? ChatWaitMark()
                self.install(mark, id: id, host: host)
                mark.frame = frame
                mark.apply(model)
            default:
                call.reject("Unknown chat surface"); return
            }
            call.resolve()
        }
    }

    private func install(_ view: UIView, id: String, host: UIView) {
        guard slots[id] !== view || view.superview !== host else { return }
        slots[id]?.removeFromSuperview()
        slots[id] = view
        host.addSubview(view)
    }
}

typealias ChatSurfaceAction = (String, [String: Any]) -> Void

private func chatBox(_ value: Any?) -> CGRect? {
    guard let b = value as? [String: NSNumber], let x = b["x"], let y = b["y"],
          let w = b["width"], let h = b["height"], w.doubleValue > 0, h.doubleValue > 0 else { return nil }
    return CGRect(x: x.doubleValue, y: y.doubleValue, width: w.doubleValue, height: h.doubleValue)
}

private struct ChatRow: Equatable {
    let id: String
    let title: String
    let subtitle: String
    let more: String
    let disabled: Bool
    let face: String

    init?(_ data: [String: Any]) {
        guard let id = data["id"] as? String, let title = data["title"] as? String else { return nil }
        self.id = id
        self.title = title
        subtitle = data["subtitle"] as? String ?? ""
        more = data["more"] as? String ?? ""
        disabled = data["disabled"] as? Bool ?? false
        face = data["face"] as? String ?? ""
    }
}

private final class ChatRowsView: UITableView, UITableViewDataSource, UITableViewDelegate {
    private let action: ChatSurfaceAction
    private var rows: [ChatRow] = []
    private var icons: [String: UIImage] = [:]
    private var pending = Set<String>()
    private var positioned = false
    init(action: @escaping ChatSurfaceAction) {
        self.action = action
        super.init(frame: .zero, style: .plain)
        dataSource = self
        delegate = self
        rowHeight = 64
        estimatedRowHeight = 0
        separatorStyle = .none
        contentInsetAdjustmentBehavior = .never
        backgroundColor = .systemBackground
        register(UITableViewCell.self, forCellReuseIdentifier: "chat")
    }
    required init?(coder: NSCoder) { nil }

    func apply(_ model: [String: Any], web: WKWebView, cssFrame: CGRect) {
        let data = model["rows"] as? [[String: Any]] ?? []
        let next = data.compactMap(ChatRow.init)
        if rows != next {
            let valid = Set(next.map { $0.id + $0.face })
            icons = icons.filter { valid.contains($0.key) }
            rows = next
            reloadData()
        }
        if !positioned {
            positioned = true
            setContentOffset(CGPoint(x: 0, y: model["offset"] as? Double ?? 0), animated: false)
        }
        // Keep the actual rendered avatar, including the uploaded slide or the
        // host's badge. A scrolling native table moves the source list with it.
        for item in data {
            guard let row = ChatRow(item), let box = chatBox(item["icon"]) else { continue }
            let key = row.id + row.face
            guard icons[key] == nil, !pending.contains(key) else { continue }
            let icon = CGRect(x: box.minX - cssFrame.minX, y: box.minY - cssFrame.minY,
                              width: box.width, height: box.height).insetBy(dx: -2, dy: -2)
            let rect = convert(icon.offsetBy(dx: bounds.minX, dy: bounds.minY), to: web)
            guard web.bounds.contains(rect) else { continue }
            let config = WKSnapshotConfiguration()
            config.rect = rect
            config.afterScreenUpdates = true
            pending.insert(key)
            web.takeSnapshot(with: config) { [weak self] image, _ in
                guard let self else { return }
                self.pending.remove(key)
                guard let image, let i = self.rows.firstIndex(of: row) else { return }
                self.icons[key] = image
                if let cell = self.cellForRow(at: IndexPath(row: i, section: 0)) { self.configure(cell, row: row) }
            }
        }
    }
    func tableView(_ tableView: UITableView, numberOfRowsInSection section: Int) -> Int { rows.count }
    func tableView(_ tableView: UITableView, cellForRowAt indexPath: IndexPath) -> UITableViewCell {
        let cell = dequeueReusableCell(withIdentifier: "chat", for: indexPath)
        configure(cell, row: rows[indexPath.row])
        return cell
    }
    private func configure(_ cell: UITableViewCell, row: ChatRow) {
        var content = UIListContentConfiguration.subtitleCell()
        content.text = row.title
        content.secondaryText = row.subtitle.isEmpty ? nil : row.subtitle
        content.textProperties.font = .systemFont(ofSize: 16, weight: .medium)
        content.textProperties.color = row.disabled ? .secondaryLabel : .label
        content.image = icons[row.id + row.face]
        content.imageProperties.reservedLayoutSize = CGSize(width: 28, height: 28)
        content.imageProperties.maximumSize = CGSize(width: 28, height: 28)
        content.directionalLayoutMargins = NSDirectionalEdgeInsets(top: 0, leading: 20, bottom: 0, trailing: 12)
        content.imageToTextPadding = 10
        cell.contentConfiguration = content
        cell.selectionStyle = row.disabled ? .none : .default
        cell.isAccessibilityElement = true
        cell.accessibilityCustomActions = nil
        cell.accessoryView = nil
        if !row.more.isEmpty {
            let button = UIButton(type: .system)
            button.frame.size = CGSize(width: 44, height: 44)
            button.setImage(UIImage(systemName: "ellipsis"), for: .normal)
            button.tintColor = .secondaryLabel
            button.accessibilityLabel = row.more
            button.addAction(UIAction { [weak self] _ in self?.action("options", ["row": row.id]) }, for: .touchUpInside)
            cell.accessoryView = button
            cell.accessibilityCustomActions = [UIAccessibilityCustomAction(name: row.more) { [weak self] _ in
                self?.action("options", ["row": row.id])
                return true
            }]
        }
        cell.accessibilityLabel = row.title
        cell.accessibilityTraits = row.disabled ? [.button, .notEnabled] : [.button]
    }
    func tableView(_ tableView: UITableView, didSelectRowAt indexPath: IndexPath) {
        deselectRow(at: indexPath, animated: true)
        let row = rows[indexPath.row]
        if !row.disabled { action("open", ["row": row.id]) }
    }
    func scrollViewDidScroll(_ scrollView: UIScrollView) {
        if positioned { action("scroll", ["value": String(Double(max(0, contentOffset.y)))]) }
    }
}

private final class ChatNavigationBar: UINavigationBar {
    private let action: ChatSurfaceAction
    private let page = UINavigationItem()
    private var allowsDump = false
    init(action: @escaping ChatSurfaceAction) {
        self.action = action
        super.init(frame: .zero)
        let appearance = UINavigationBarAppearance()
        appearance.configureWithOpaqueBackground()
        appearance.backgroundColor = .systemBackground
        appearance.shadowColor = .clear
        standardAppearance = appearance
        scrollEdgeAppearance = appearance
        compactAppearance = appearance
        tintColor = .label
        setItems([page], animated: false)
        addGestureRecognizer(UIPanGestureRecognizer(target: self, action: #selector(pulled(_:))))
    }
    required init?(coder: NSCoder) { nil }
    @objc private func pulled(_ gesture: UIPanGestureRecognizer) {
        let delta = gesture.translation(in: self)
        if allowsDump && gesture.state == .ended && delta.y >= 90 && delta.y > abs(delta.x) { action("dump", [:]) }
    }
    func apply(_ data: [String: Any]) {
        allowsDump = data["dump"] as? Bool == true
        page.leftBarButtonItem = nil
        if data["branded"] as? Bool == true {
            let brand = UIStackView()
            brand.alignment = .center
            brand.spacing = 2
            for diameter: CGFloat in [4.5, 6.5, 4.5] {
                let dot = UIView(frame: .zero)
                dot.backgroundColor = .label
                dot.layer.cornerRadius = diameter / 2
                brand.addArrangedSubview(dot)
                NSLayoutConstraint.activate([dot.widthAnchor.constraint(equalToConstant: diameter), dot.heightAnchor.constraint(equalToConstant: diameter)])
            }
            if let last = brand.arrangedSubviews.last { brand.setCustomSpacing(7, after: last) }
            let name = UILabel()
            name.font = .systemFont(ofSize: 17, weight: .semibold)
            name.text = "WillpowerLab"
            brand.addArrangedSubview(name)
            page.leftBarButtonItem = UIBarButtonItem(customView: brand)
        } else if let back = data["back"] as? String, !back.isEmpty {
            var config = UIButton.Configuration.plain()
            config.title = back
            config.image = UIImage(systemName: "chevron.backward")
            config.imagePadding = 3
            config.contentInsets = .zero
            let button = UIButton(configuration: config, primaryAction: UIAction { [weak self] _ in self?.action("back", [:]) })
            page.leftBarButtonItem = UIBarButtonItem(customView: button)
        }
        page.titleView = nil
        page.title = data["title"] as? String
        if data["edits"] as? Bool == true {
            let title = UIButton(type: .system)
            title.titleLabel?.font = .systemFont(ofSize: 16, weight: .semibold)
            title.titleLabel?.lineBreakMode = .byTruncatingTail
            title.setTitle(page.title, for: .normal)
            title.addAction(UIAction { [weak self] _ in self?.action("title", [:]) }, for: .touchUpInside)
            page.titleView = title
        }
        page.rightBarButtonItem = nil
        if let label = data["profile"] as? String, !label.isEmpty {
            let avatar = UIButton(type: .system)
            avatar.setTitle(data["initial"] as? String, for: .normal)
            avatar.titleLabel?.font = .systemFont(ofSize: 16, weight: .semibold)
            avatar.backgroundColor = .secondarySystemBackground
            avatar.layer.cornerRadius = 20
            avatar.accessibilityLabel = label
            NSLayoutConstraint.activate([avatar.widthAnchor.constraint(equalToConstant: 40), avatar.heightAnchor.constraint(equalToConstant: 40)])
            avatar.addAction(UIAction { [weak self] _ in self?.action("profile", [:]) }, for: .touchUpInside)
            page.rightBarButtonItem = UIBarButtonItem(customView: avatar)
        }
    }
}

private final class ChatSearchBar: UISearchBar, UISearchBarDelegate {
    private let action: ChatSurfaceAction
    private var requestedFocus = false
    private var revision = 0
    init(action: @escaping ChatSurfaceAction) {
        self.action = action
        super.init(frame: .zero)
        delegate = self
        searchBarStyle = .minimal
        searchTextField.autocapitalizationType = .none
        searchTextField.autocorrectionType = .no
        tintColor = .label
    }
    required init?(coder: NSCoder) { nil }
    func apply(_ model: [String: Any]) {
        placeholder = model["placeholder"] as? String
        let acknowledged = model["revision"] as? Int ?? 0
        if acknowledged >= revision && searchTextField.markedTextRange == nil { text = model["text"] as? String }
        revision = max(revision, acknowledged)
        if !requestedFocus { requestedFocus = true; becomeFirstResponder() }
    }
    func searchBar(_ searchBar: UISearchBar, textDidChange searchText: String) {
        revision += 1
        action("change", ["value": searchText, "revision": revision])
    }
    func searchBarSearchButtonClicked(_ searchBar: UISearchBar) { resignFirstResponder() }
}

private final class ChatWaitMark: UIView {
    private let dots = [CALayer(), CALayer(), CALayer()]
    private var motion: Bool?
    private var pageReducesMotion = false
    override init(frame: CGRect) {
        super.init(frame: frame)
        isUserInteractionEnabled = false
        dots.forEach { layer.addSublayer($0) }
        NotificationCenter.default.addObserver(self, selector: #selector(reduceMotionChanged),
          name: UIAccessibility.reduceMotionStatusDidChangeNotification, object: nil)
    }
    required init?(coder: NSCoder) { nil }
    func apply(_ model: [String: Any]) {
        backgroundColor = chatColor(model["background"]) ?? .secondarySystemBackground
        let ink = chatColor(model["ink"]) ?? .secondaryLabel
        for dot in dots { dot.backgroundColor = ink.cgColor }
        pageReducesMotion = model["reduceMotion"] as? Bool ?? false
        reduceMotionChanged()
    }
    @objc private func reduceMotionChanged() {
        let animate = !UIAccessibility.isReduceMotionEnabled && !pageReducesMotion
        guard motion != animate else { return }
        motion = animate
        for (index, dot) in dots.enumerated() {
            dot.removeAnimation(forKey: "opacity")
            if animate {
                let fade = CABasicAnimation(keyPath: "opacity")
                fade.fromValue = 0.4
                fade.toValue = 1
                fade.duration = 0.6
                fade.autoreverses = true
                fade.repeatCount = .infinity
                fade.beginTime = CACurrentMediaTime() - Double(2 - index) * 0.12
                dot.add(fade, forKey: "opacity")
            }
        }
    }
    override func layoutSubviews() {
        super.layoutSubviews()
        layer.cornerRadius = bounds.height / 2
        let d = max(2, round(bounds.width * 0.1)), gap = max(2, round(bounds.width * 0.06))
        CATransaction.begin()
        CATransaction.setDisableActions(true)
        for (i, dot) in dots.enumerated() {
            dot.frame = CGRect(x: bounds.midX - d / 2 + CGFloat(i - 1) * (d + gap), y: bounds.midY - d / 2, width: d, height: d)
            dot.cornerRadius = d / 2
        }
        CATransaction.commit()
    }
}

private func chatColor(_ value: Any?) -> UIColor? {
    guard let css = value as? String, css.hasPrefix("rgb"), let begin = css.firstIndex(of: "("),
          let end = css.lastIndex(of: ")") else { return nil }
    let parts = css[css.index(after: begin)..<end].split(separator: ",").compactMap { Double($0.trimmingCharacters(in: .whitespaces)) }
    guard parts.count >= 3 else { return nil }
    return UIColor(red: parts[0]/255, green: parts[1]/255, blue: parts[2]/255, alpha: parts.count == 4 ? parts[3] : 1)
}
