import UIKit

final class ChatDockView: UIView, UITextViewDelegate {
    private let action: ChatSurfaceAction
    private let secondary = UIButton(type: .system)
    private let primary = UIButton(type: .system)
    private let stop = UIButton(type: .system)
    private let input = UITextView()
    private let hint = UILabel()
    private let clock = UILabel()
    private let wave = UIStackView()
    private let pill = UIStackView()
    private var placement: [NSLayoutConstraint] = []
    private var model: [String: Any] = [:]
    private var attachmentOptions: [[String: String]] = []
    private var revision = 0
    private var viewportTop: CGFloat = 0

    init(action: @escaping ChatSurfaceAction) {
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
        for height: CGFloat in [7, 13, 9, 18, 12, 21, 14, 8, 15, 11] {
            let bar = UIView()
            bar.backgroundColor = .secondaryLabel
            bar.layer.cornerRadius = 1.5
            wave.addArrangedSubview(bar)
            NSLayoutConstraint.activate([bar.heightAnchor.constraint(equalToConstant: height), bar.widthAnchor.constraint(equalToConstant: 3)])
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
        let time = data["elapsed"] as? Int ?? 0
        clock.text = String(format: "%d:%02d", time / 60, time % 60)
        setIcon(secondary, symbol: recording ? "trash" : "plus", label: recording ? "discard" : "fileLabel")
        secondary.isEnabled = recording || data["files"] as? Bool == true
        let options = !recording && secondary.isEnabled ? data["fileOptions"] as? [[String: String]] ?? [] : []
        updateAttachmentMenu(options)
        setIcon(stop, symbol: "stop.fill", label: "micLabel")
        stop.tintColor = .systemRed
        refreshPrimary()
    }
    private func updateAttachmentMenu(_ options: [[String: String]]) {
        guard options != attachmentOptions else { return }
        attachmentOptions = options
        let items: [UIAction] = options.compactMap { option in
            guard let id = option["id"], let title = option["title"] else { return nil }
            let image = option["symbol"].flatMap { UIImage(systemName: $0) }
            return UIAction(title: title, image: image) { [weak self] _ in
                guard let self, self.window != nil, !self.recording, self.secondary.isEnabled,
                      self.attachmentOptions.contains(where: { $0["id"] == id }) else { return }
                self.input.resignFirstResponder()
                self.action("attachment", ["value": id])
            }
        }
        secondary.menu = items.isEmpty ? nil : UIMenu(children: items)
        secondary.showsMenuAsPrimaryAction = !items.isEmpty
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
        guard !secondary.showsMenuAsPrimaryAction else { return }
        if !recording { input.resignFirstResponder() }
        action(recording ? "discard" : "files", [:])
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
