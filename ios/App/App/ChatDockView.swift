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
    private var levels: [NSLayoutConstraint] = []
    private let recordingDot = UIView()
    private let pill = UIStackView()
    private var placement: [NSLayoutConstraint] = []
    private var model: [String: Any] = [:]
    private var attachmentOptions: [ChatAttachmentOption] = []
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
            let width = button.widthAnchor.constraint(equalToConstant: 44)
            width.priority = UILayoutPriority(999) // A hidden arranged button has zero width.
            width.isActive = true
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
        let dotWidth = recordingDot.widthAnchor.constraint(equalToConstant: 8)
        dotWidth.priority = UILayoutPriority(999)
        NSLayoutConstraint.activate([dotWidth, recordingDot.heightAnchor.constraint(equalToConstant: 8)])
        for _ in 0..<10 {
            let bar = UIView()
            bar.backgroundColor = .secondaryLabel
            bar.layer.cornerRadius = 1.5
            wave.addArrangedSubview(bar)
            let height = bar.heightAnchor.constraint(equalToConstant: 2)
            levels.append(height)
            let width = bar.widthAnchor.constraint(equalToConstant: 3)
            width.priority = UILayoutPriority(999)
            NSLayoutConstraint.activate([height, width])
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
            let bottom = bottomAnchor.constraint(equalTo: host.topAnchor, constant: frame.maxY)
            bottom.priority = .defaultHigh
            placement = [leadingAnchor.constraint(equalTo: host.leadingAnchor, constant: frame.minX),
                         widthAnchor.constraint(equalToConstant: frame.width), heightAnchor.constraint(equalToConstant: max(44, frame.height)), bottom]
            NSLayoutConstraint.activate(placement + [bottomAnchor.constraint(lessThanOrEqualTo: host.keyboardLayoutGuide.topAnchor, constant: -6)])
        }
        placement[0].constant = frame.minX
        placement[1].constant = frame.width
        placement[2].constant = max(44, frame.height)
        placement[3].constant = frame.maxY
    }
    private var recording: Bool { model["recording"] as? Bool == true }
    private var hasAttachment: Bool { model["stagedFile"] as? Bool == true }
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
            secondary.menu = options.isEmpty ? nil : UIMenu(children: options.map(attachmentAction))
            secondary.showsMenuAsPrimaryAction = !options.isEmpty
        }
        setIcon(stop, symbol: "stop.fill", label: "micLabel")
        stop.tintColor = .systemRed
        refreshPrimary()
    }
    private func attachmentAction(_ option: ChatAttachmentOption) -> UIAction {
        UIAction(title: option.title, image: option.symbol.flatMap { UIImage(systemName: $0) }) { [weak self] _ in
            guard let self, self.window != nil, self.secondary.isEnabled, !self.recording,
                  self.attachmentOptions.contains(option) else { return }
            self.action("attachment", ["value": option.id])
        }
    }

    private func setIcon(_ button: UIButton, symbol: String, label: String) {
        button.setImage(UIImage(systemName: symbol, withConfiguration: UIImage.SymbolConfiguration(pointSize: 18, weight: .medium)), for: .normal)
        button.accessibilityLabel = model[label] as? String
    }
    private func refreshPrimary() {
        let sends = hasWords || recording || hasAttachment
        setIcon(primary, symbol: sends ? "arrow.up" : "mic", label: sends ? "send" : "micLabel")
        primary.backgroundColor = sends ? .label : .clear
        primary.tintColor = sends ? .systemBackground : .label
        primary.isEnabled = model["busy"] as? Bool != true && (sends || model["mic"] as? Bool == true)
        hint.isHidden = !input.text.isEmpty || recording
    }
    @objc private func secondaryTapped() {
        if recording {
            action("discard", [:])
        } else if attachmentOptions.isEmpty {
            action("files", [:])
        }
    }
    @objc private func stopTapped() { action("mic", [:]) }
    @objc private func primaryTapped() {
        if recording { action("finish", [:]); return }
        if hasWords || hasAttachment { action("send", ["value": input.text ?? "", "revision": revision]); return }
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
