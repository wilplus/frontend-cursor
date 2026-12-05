import UIKit

final class ChatDockView: UIView, UITextViewDelegate {
    private let action: ChatSurfaceAction
    private weak var presenter: UIViewController?
    private weak var attachmentSheet: UINavigationController?
    private let secondary = UIButton(type: .system)
    private let primary = UIButton(type: .system)
    private let stop = UIButton(type: .system)
    private let input = UITextView()
    private let hint = UILabel()
    private let clock = UILabel()
    private let wave = UIStackView()
    private var levels: [NSLayoutConstraint] = []
    private let recordingDot = UIView()
    private let pill = UIStackView()
    private var placement: [NSLayoutConstraint] = []
    private var model: [String: Any] = [:]
    private var attachmentOptions: [ChatAttachmentOption] = []
    private var revision = 0
    private var viewportTop: CGFloat = 0

    init(presenter: UIViewController?, action: @escaping ChatSurfaceAction) {
        self.presenter = presenter
        self.action = action
        super.init(frame: .zero)
        backgroundColor = .systemBackground
        let row = UIStackView(arrangedSubviews: [secondary, pill])
        row.alignment = .center
        row.spacing = 8
        row.translatesAutoresizingMaskIntoConstraints = false
        addSubview(row)
        pill.axis = .horizontal
        pill.alignment = .center
        pill.backgroundColor = .secondarySystemBackground
        pill.layer.cornerRadius = 22
        pill.isLayoutMarginsRelativeArrangement = true
        pill.layoutMargins = UIEdgeInsets(top: 0, left: 8, bottom: 0, right: 3)
        [stop, wave, clock, input, primary].forEach { pill.addArrangedSubview($0) }
        for button in [secondary, primary, stop] {
            button.widthAnchor.constraint(equalToConstant: 44).isActive = true
            button.heightAnchor.constraint(equalToConstant: 44).isActive = true
            button.tintColor = .label
            button.layer.cornerRadius = 22
        }
        secondary.backgroundColor = .secondarySystemBackground
        input.backgroundColor = .clear
        input.font = .systemFont(ofSize: 16)
        input.textColor = .label
        input.textContainer.lineFragmentPadding = 0
        input.textContainerInset = UIEdgeInsets(top: 11, left: 3, bottom: 9, right: 0)
        input.autocapitalizationType = .sentences
        input.returnKeyType = .default
        input.delegate = self
        hint.font = input.font
        hint.textColor = .placeholderText
        hint.isUserInteractionEnabled = false
        hint.isAccessibilityElement = false
        hint.translatesAutoresizingMaskIntoConstraints = false
        input.addSubview(hint)
        clock.font = .monospacedDigitSystemFont(ofSize: 14, weight: .medium)
        clock.setContentHuggingPriority(.required, for: .horizontal)
        wave.axis = .horizontal
        wave.alignment = .center
        wave.spacing = 2
        recordingDot.backgroundColor = .systemRed
        recordingDot.layer.cornerRadius = 4
        wave.addArrangedSubview(recordingDot)
        NSLayoutConstraint.activate([recordingDot.widthAnchor.constraint(equalToConstant: 8),
                                     recordingDot.heightAnchor.constraint(equalToConstant: 8)])
        for _ in 0..<10 {
            let bar = UIView()
            bar.backgroundColor = .secondaryLabel
            bar.layer.cornerRadius = 1.5
            wave.addArrangedSubview(bar)
            let height = bar.heightAnchor.constraint(equalToConstant: 2)
            levels.append(height)
            NSLayoutConstraint.activate([height, bar.widthAnchor.constraint(equalToConstant: 3)])
        }
        let space = UIView()
        wave.addArrangedSubview(space)
        pill.setCustomSpacing(6, after: clock)
        NSLayoutConstraint.activate([
            row.leadingAnchor.constraint(equalTo: leadingAnchor), row.trailingAnchor.constraint(equalTo: trailingAnchor),
            row.topAnchor.constraint(equalTo: topAnchor), row.bottomAnchor.constraint(equalTo: bottomAnchor),
            pill.heightAnchor.constraint(equalTo: row.heightAnchor),
            input.heightAnchor.constraint(equalTo: pill.heightAnchor),
            hint.topAnchor.constraint(equalTo: input.topAnchor, constant: 11),
            hint.leadingAnchor.constraint(equalTo: input.leadingAnchor, constant: 3),
            hint.widthAnchor.constraint(lessThanOrEqualTo: input.widthAnchor, constant: -4)
        ])
        secondary.addTarget(self, action: #selector(secondaryTapped), for: .touchUpInside)
        primary.addTarget(self, action: #selector(primaryTapped), for: .touchUpInside)
        stop.addTarget(self, action: #selector(stopTapped), for: .touchUpInside)
        NotificationCenter.default.addObserver(self, selector: #selector(keyboardChanged(_:)), name: UIResponder.keyboardWillChangeFrameNotification, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(keyboardHidden), name: UIResponder.keyboardWillHideNotification, object: nil)
    }
    required init?(coder: NSCoder) { nil }

    @objc private func keyboardChanged(_ event: Notification) {
        guard input.isFirstResponder, let host = superview, let window = host.window,
              let end = event.userInfo?[UIResponder.keyboardFrameEndUserInfoKey] as? CGRect else { return }
        let keyboard = host.convert(end, from: window.screen.coordinateSpace)
        let coversBottom = keyboard.minY < host.bounds.maxY && keyboard.maxY >= host.bounds.maxY - 1
        action("keyboard", ["value": coversBottom ? String(Double(keyboard.minY - viewportTop)) : ""])
    }
    @objc private func keyboardHidden() { action("keyboard", ["value": ""]) }
    func textViewDidBeginEditing(_ textView: UITextView) { action("focus", [:]) }
    func textViewDidEndEditing(_ textView: UITextView) { action("keyboard", ["value": ""]) }

    func place(in host: UIView, frame: CGRect, cssTop: CGFloat) {
        viewportTop = frame.minY - cssTop
        if placement.isEmpty {
            translatesAutoresizingMaskIntoConstraints = false
            let bottom = bottomAnchor.constraint(equalTo: host.topAnchor)
            bottom.priority = .defaultHigh
            placement = [leadingAnchor.constraint(equalTo: host.leadingAnchor),
                         widthAnchor.constraint(equalToConstant: 44), heightAnchor.constraint(equalToConstant: 44), bottom]
            NSLayoutConstraint.activate(placement + [bottomAnchor.constraint(lessThanOrEqualTo: host.keyboardLayoutGuide.topAnchor, constant: -6)])
        }
        placement[0].constant = frame.minX
        placement[1].constant = frame.width
        placement[2].constant = max(44, frame.height)
        placement[3].constant = frame.maxY
    }
    private var recording: Bool { model["recording"] as? Bool == true }
    private var hasWords: Bool { !input.text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty }

    func apply(_ data: [String: Any]) {
        model = data
        let acknowledged = data["revision"] as? Int ?? 0
        if acknowledged >= revision, input.markedTextRange == nil, let text = data["text"] as? String, text != input.text {
            input.text = text
        }
        revision = max(revision, acknowledged)
        hint.text = data["placeholder"] as? String
        input.accessibilityLabel = data["label"] as? String
        if recording && input.isFirstResponder { input.resignFirstResponder() }
        input.isHidden = recording
        for item in [stop, wave, clock] as [UIView] { item.isHidden = !recording }
        let samples = (data["levels"] as? [NSNumber] ?? []).suffix(levels.count)
        recordingDot.isHidden = !samples.isEmpty
        for (index, height) in levels.enumerated() {
            let bar = wave.arrangedSubviews[index + 1]
            bar.isHidden = index >= samples.count
            if !bar.isHidden {
                let level = CGFloat(truncating: samples[samples.startIndex + index])
                height.constant = 2 + 19 * min(1, max(0, level))
            }
        }
        let time = data["elapsed"] as? Int ?? 0
        clock.text = String(format: "%d:%02d", time / 60, time % 60)
        setIcon(secondary, symbol: recording ? "trash" : "plus", label: recording ? "discard" : "fileLabel")
        secondary.isEnabled = recording || data["files"] as? Bool == true
        let rawOptions = data["fileOptions"] as? [[String: Any]] ?? []
        let options = !recording && secondary.isEnabled ? rawOptions.compactMap(ChatAttachmentOption.init) : []
        if options != attachmentOptions {
            attachmentOptions = options
            attachmentSheet?.dismiss(animated: true)
        }
        setIcon(stop, symbol: "stop.fill", label: "micLabel")
        stop.tintColor = .systemRed
        refreshPrimary()
    }
    override func didMoveToWindow() {
        super.didMoveToWindow()
        if window == nil { attachmentSheet?.dismiss(animated: false) }
    }

    private func openAttachments() {
        guard !attachmentOptions.isEmpty, let presenter, presenter.viewIfLoaded?.window != nil else {
            action("files", [:])
            return
        }
        guard presenter.presentedViewController == nil else { return }
        let choices = ChatAttachmentSheet(options: attachmentOptions) { [weak self] option in
            guard let self, self.window != nil, !self.recording, self.secondary.isEnabled,
                  self.attachmentOptions.contains(option) else { return }
            self.action("attachment", ["value": option.id])
        }
        choices.title = secondary.accessibilityLabel
        let navigation = UINavigationController(rootViewController: choices)
        navigation.modalPresentationStyle = .pageSheet
        if let sheet = navigation.sheetPresentationController {
            if #available(iOS 16.0, *) {
                let optionHeight = CGFloat(attachmentOptions.count) * 54 + 104
                sheet.detents = [.custom { context in min(optionHeight, context.maximumDetentValue) }, .large()]
            } else {
                sheet.detents = [.medium(), .large()]
            }
            sheet.prefersGrabberVisible = true
        }
        attachmentSheet = navigation
        presenter.present(navigation, animated: true)
    }

    private func setIcon(_ button: UIButton, symbol: String, label: String) {
        button.setImage(UIImage(systemName: symbol, withConfiguration: UIImage.SymbolConfiguration(pointSize: 18, weight: .medium)), for: .normal)
        button.accessibilityLabel = model[label] as? String
    }
    private func refreshPrimary() {
        let sends = hasWords || recording
        setIcon(primary, symbol: sends ? "arrow.up" : "mic", label: sends ? "send" : "micLabel")
        primary.backgroundColor = sends ? .label : .clear
        primary.tintColor = sends ? .systemBackground : .label
        primary.isEnabled = model["busy"] as? Bool != true && (sends || model["mic"] as? Bool == true)
        hint.isHidden = !input.text.isEmpty || recording
    }
    @objc private func secondaryTapped() {
        if recording {
            action("discard", [:])
        } else {
            input.resignFirstResponder()
            openAttachments()
        }
    }
    @objc private func stopTapped() { action("mic", [:]) }
    @objc private func primaryTapped() {
        if recording { action("finish", [:]); return }
        if hasWords { action("send", ["value": input.text ?? "", "revision": revision]); return }
        input.resignFirstResponder()
        action("mic", [:])
    }
    func textViewDidChange(_ textView: UITextView) {
        revision += 1
        refreshPrimary()
        action("change", ["value": textView.text ?? "", "revision": revision])
    }
    func textView(_ textView: UITextView, shouldChangeTextIn range: NSRange, replacementText text: String) -> Bool {
        guard let limit = model["maxLength"] as? Int, limit >= 0 else { return true }
        return (textView.text as NSString).length - range.length + (text as NSString).length <= limit
    }
}

private struct ChatAttachmentOption: Equatable {
    let id: String
    let title: String
    let symbol: String?

    init?(_ data: [String: Any]) {
        guard let id = data["id"] as? String, let title = data["title"] as? String else { return nil }
        self.id = id
        self.title = title
        symbol = data["symbol"] as? String
    }
}

private final class ChatAttachmentSheet: UITableViewController {
    private let options: [ChatAttachmentOption]
    private let select: (ChatAttachmentOption) -> Void

    init(options: [ChatAttachmentOption], select: @escaping (ChatAttachmentOption) -> Void) {
        self.options = options
        self.select = select
        super.init(style: .insetGrouped)
    }
    required init?(coder: NSCoder) { nil }

    override func viewDidLoad() {
        super.viewDidLoad()
        tableView.register(UITableViewCell.self, forCellReuseIdentifier: "attachment")
        tableView.rowHeight = UITableView.automaticDimension
        tableView.estimatedRowHeight = 52
        navigationItem.rightBarButtonItem = UIBarButtonItem(barButtonSystemItem: .cancel, target: self, action: #selector(close))
    }

    @objc private func close() { dismiss(animated: true) }

    override func tableView(_ tableView: UITableView, numberOfRowsInSection section: Int) -> Int { options.count }

    override func tableView(_ tableView: UITableView, cellForRowAt indexPath: IndexPath) -> UITableViewCell {
        let option = options[indexPath.row]
        let cell = tableView.dequeueReusableCell(withIdentifier: "attachment", for: indexPath)
        var face = cell.defaultContentConfiguration()
        face.text = option.title
        face.textProperties.numberOfLines = 0
        face.image = option.symbol.flatMap { UIImage(systemName: $0) }
        face.imageProperties.tintColor = .label
        cell.contentConfiguration = face
        cell.accessibilityTraits.insert(.button)
        return cell
    }

    override func tableView(_ tableView: UITableView, didSelectRowAt indexPath: IndexPath) {
        let option = options[indexPath.row]
        // Finish the system sheet's transition before WebKit opens Files or another chat control.
        dismiss(animated: true) { [select] in select(option) }
    }
}
