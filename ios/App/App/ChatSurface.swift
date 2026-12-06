import Capacitor
import UIKit
import WebKit

// React owns the authenticated conversation and its actions. Native views exist
// only while their corresponding controls are visible in the web view.
@objc(ChatSurfacePlugin)
public final class ChatSurfacePlugin: CAPPlugin, CAPBridgedPlugin, UIGestureRecognizerDelegate {
    public let identifier = "ChatSurfacePlugin"
    public let jsName = "ChatSurface"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "capabilities", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "present", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "remove", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pickAttachment", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "readAttachment", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "releaseAttachment", returnType: CAPPluginReturnPromise)
    ]
    let controls = ChatControlsContainer()
    private let backgroundTap = UITapGestureRecognizer()
    private let downwardDrag = UIPanGestureRecognizer()
    private let attachments = ChatAttachmentPicker()
    private var slots: [String: UIView] = [:]
    private var navigation: NSKeyValueObservation?

    @objc func capabilities(_ call: CAPPluginCall) {
        call.resolve(["buttons": true, "inlineControls": true, "documentPicker": true, "stagedAttachments": true, "anchoredMenus": true])
    }

    @objc func pickAttachment(_ call: CAPPluginCall) { attachments.open(call, from: bridge?.viewController) }
    @objc func readAttachment(_ call: CAPPluginCall) { attachments.read(call) }
    @objc func releaseAttachment(_ call: CAPPluginCall) { attachments.release(call) }

    public override func load() {
        for gesture in [backgroundTap, downwardDrag] {
            gesture.cancelsTouchesInView = false
            gesture.delaysTouchesEnded = false
            gesture.delegate = self
        }
        backgroundTap.addTarget(self, action: #selector(dismissKeyboard))
        downwardDrag.addTarget(self, action: #selector(dragged(_:)))
        navigation = bridge?.webView?.observe(\.url, options: [.old, .new]) { [weak self] _, change in
            // Fragment navigation belongs to the mounted conversation. A fresh document
            // installs new slots after the old page releases its own during pagehide.
            let previous = (change.oldValue ?? nil)?.absoluteString.split(separator: "#").first
            let next = (change.newValue ?? nil)?.absoluteString.split(separator: "#").first
            guard previous != next else { return }
            DispatchQueue.main.async {
                guard let self, !self.slots.isEmpty else { return }
                self.controls.endEditing(true)
                self.slots.values.forEach { $0.removeFromSuperview() }
                self.slots.removeAll()
                self.bridge?.triggerWindowJSEvent(eventName: "willabChatSurfacesReset")
            }
        }
    }

    @objc func remove(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if let id = call.getString("id"), let slot = self.slots.removeValue(forKey: id) {
                slot.endEditing(true)
                slot.removeFromSuperview()
            }
            call.resolve()
        }
    }

    @objc func present(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let web = self.bridge?.webView, let parent = web.superview, web.window != nil,
                  let id = call.getString("id"), let kind = call.getString("kind"),
                  let rect = chatBox(call.options["box"]), let model = call.options["model"] as? [String: Any] else {
                call.reject("Chat surface unavailable"); return
            }
            let host = self.controls
            if host.superview !== parent {
                host.frame = parent.bounds
                host.autoresizingMask = [.flexibleWidth, .flexibleHeight]
                parent.insertSubview(host, aboveSubview: web)
                parent.addGestureRecognizer(self.backgroundTap)
                parent.addGestureRecognizer(self.downwardDrag)
                web.scrollView.keyboardDismissMode = .interactive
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
            case "button":
                let button = self.slots[id] as? ChatThreadButton ?? ChatThreadButton(action: action)
                self.install(button, id: id, host: host)
                button.frame = frame
                button.apply(model)
                let natural = button.sizeThatFits(CGSize(width: CGFloat.greatestFiniteMagnitude, height: CGFloat.greatestFiniteMagnitude))
                let wrapped = button.sizeThatFits(CGSize(width: frame.width, height: .greatestFiniteMagnitude))
                call.resolve(["labelWidth": ceil(natural.width), "labelHeight": max(44, ceil(wrapped.height))])
                return
            case "inline":
                let button = self.slots[id] as? ChatInlineButton ?? ChatInlineButton(frame: .zero)
                guard button.apply(model, size: frame.size) else {
                    self.slots.removeValue(forKey: id)?.removeFromSuperview()
                    call.reject("Use the full web label"); return
                }
                self.install(button, id: id, host: host)
                button.frame = frame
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

    @objc private func dismissKeyboard() { controls.endEditing(true) }

    @objc private func dragged(_ gesture: UIPanGestureRecognizer) {
        if gesture.state == .began { dismissKeyboard() }
    }

    public func gestureRecognizerShouldBegin(_ gesture: UIGestureRecognizer) -> Bool {
        guard gesture === downwardDrag else { return true }
        let v = downwardDrag.velocity(in: controls)
        return v.y > abs(v.x)
    }

    public func gestureRecognizer(_ gesture: UIGestureRecognizer, shouldReceive touch: UITouch) -> Bool {
        guard !controls.isHidden, let touched = touch.view,
              slots.values.contains(where: { ($0 as? ChatDockView)?.isEditing == true ||
                                              ($0 as? UISearchBar)?.searchTextField.isFirstResponder == true })
        else { return false }
        // Let typing, selection handles, attachment menus and native buttons own their touches.
        var ancestor: UIView? = touched
        while let view = ancestor {
            if view is UIControl || view is UITextView || view is UISearchBar || view is ChatDockView { return false }
            if view === controls || view === bridge?.webView { return true }
            ancestor = view.superview
        }
        return false
    }

    public func gestureRecognizer(_ gesture: UIGestureRecognizer,
        shouldRecognizeSimultaneouslyWith other: UIGestureRecognizer) -> Bool { true }

    private func install(_ view: UIView, id: String, host: UIView) {
        guard slots[id] !== view || view.superview !== host else { return }
        slots[id]?.removeFromSuperview()
        slots[id] = view
        host.addSubview(view)
    }
}

// Only controls intercept touches. The live conversation still receives its own scrolls and taps.
final class ChatControlsContainer: UIView {
    override func hitTest(_ point: CGPoint, with event: UIEvent?) -> UIView? {
        let target = super.hitTest(point, with: event)
        return target === self ? nil : target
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
    let menu: [ChatMenuItem]
    let disabled: Bool
    let face: String

    init?(_ data: [String: Any]) {
        guard let id = data["id"] as? String, let title = data["title"] as? String else { return nil }
        self.id = id
        self.title = title
        subtitle = data["subtitle"] as? String ?? ""
        more = data["more"] as? String ?? ""
        menu = (data["menu"] as? [[String: Any]] ?? []).compactMap(ChatMenuItem.init)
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
        keyboardDismissMode = .interactive
        rowHeight = 64
        delaysContentTouches = false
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
                              width: box.width, height: box.height)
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
        content.imageProperties.cornerRadius = 14
        content.imageProperties.maximumSize = CGSize(width: 28, height: 28)
        content.directionalLayoutMargins = NSDirectionalEdgeInsets(top: 0, leading: 20, bottom: 0, trailing: 12)
        content.imageToTextPadding = 10
        cell.contentConfiguration = content
        cell.selectionStyle = .none
        cell.isAccessibilityElement = true
        cell.accessibilityCustomActions = nil
        if row.more.isEmpty {
            cell.accessoryView = nil
        } else {
            let key = "chat.options." + row.id
            let previous = cell.accessoryView as? ChatMenuButton
            let button: ChatMenuButton
            if let previous, previous.accessibilityIdentifier == key { button = previous }
            else { button = ChatMenuButton(type: .system) }
            button.frame.size = CGSize(width: 44, height: 44)
            button.setImage(UIImage(systemName: "ellipsis"), for: .normal)
            button.tintColor = .secondaryLabel
            button.accessibilityIdentifier = key
            button.accessibilityLabel = row.more
            button.updateOpenMenu(row.menu)
            button.pressed = { [weak self, weak button] in
                guard let self, let current = self.rows.first(where: { $0.id == row.id }), !current.more.isEmpty else { return }
                if current.menu.isEmpty {
                    self.action("options", ["row": current.id])
                    return
                }
                button?.show(current.menu, above: false) { [weak self] item in
                    guard let self, self.rows.contains(where: { $0.id == row.id && $0.menu.contains(item) }) else { return }
                    self.action("rowAction", ["row": row.id, "value": item.id])
                }
            }
            if cell.accessoryView !== button { cell.accessoryView = button }
            cell.accessibilityCustomActions = [UIAccessibilityCustomAction(name: row.more) { [weak button] _ in
                button?.accessibilityActivate() ?? false
            }]
        }
        cell.accessibilityLabel = row.title
        cell.accessibilityTraits = row.disabled ? [.button, .notEnabled] : [.button]
    }
    func tableView(_ tableView: UITableView, didSelectRowAt indexPath: IndexPath) {
        deselectRow(at: indexPath, animated: false)
        let row = rows[indexPath.row]
        if !row.disabled { action("open", ["row": row.id]) }
    }
    func scrollViewDidScroll(_ scrollView: UIScrollView) {
        if positioned { action("scroll", ["value": String(Double(max(0, contentOffset.y)))]) }
    }
}

private final class ChatNavigationBar: UIView {
    private let action: ChatSurfaceAction
    private let brand = UIStackView()
    private let back = UIButton(type: .system)
    private let title = UIButton(type: .system)
    private let profile = UIButton(type: .system)
    private let pull = UIPanGestureRecognizer()

    init(action: @escaping ChatSurfaceAction) {
        self.action = action
        super.init(frame: .zero)
        backgroundColor = .systemBackground
        tintColor = .label
        insetsLayoutMarginsFromSafeArea = false

        brand.alignment = .center
        brand.spacing = 2
        for diameter: CGFloat in [4.5, 6.5, 4.5] {
            let dot = UIView()
            dot.backgroundColor = .label
            dot.layer.cornerRadius = diameter / 2
            brand.addArrangedSubview(dot)
            NSLayoutConstraint.activate([dot.widthAnchor.constraint(equalToConstant: diameter),
                                         dot.heightAnchor.constraint(equalToConstant: diameter)])
        }
        if let last = brand.arrangedSubviews.last { brand.setCustomSpacing(7, after: last) }
        let name = UILabel()
        name.font = .systemFont(ofSize: 17, weight: .semibold)
        name.text = "WillpowerLab"
        brand.addArrangedSubview(name)
        brand.isAccessibilityElement = true
        brand.accessibilityLabel = name.text
        brand.accessibilityTraits = .staticText

        var backStyle = UIButton.Configuration.plain()
        backStyle.image = UIImage(systemName: "chevron.backward")
        backStyle.imagePadding = 3
        backStyle.contentInsets = .zero
        back.configuration = backStyle
        back.contentHorizontalAlignment = .leading
        back.addTarget(self, action: #selector(goBack), for: .touchUpInside)
        title.titleLabel?.font = .systemFont(ofSize: 16, weight: .semibold)
        title.titleLabel?.lineBreakMode = .byTruncatingTail
        title.addTarget(self, action: #selector(openTitle), for: .touchUpInside)
        profile.titleLabel?.font = .systemFont(ofSize: 16, weight: .semibold)
        profile.backgroundColor = .secondarySystemBackground
        profile.layer.cornerRadius = 22
        profile.addTarget(self, action: #selector(openProfile), for: .touchUpInside)

        let leading = UIStackView(arrangedSubviews: [brand, back])
        let trailing = UIStackView(arrangedSubviews: [profile])
        for item in [leading, title, trailing] {
            item.translatesAutoresizingMaskIntoConstraints = false
            addSubview(item)
            item.centerYAnchor.constraint(equalTo: centerYAnchor).isActive = true
        }
        // Keep short titles centered. A long title can yield space to Back and the avatar.
        let center = title.centerXAnchor.constraint(equalTo: centerXAnchor)
        center.priority = .defaultHigh
        let profileWidth = profile.widthAnchor.constraint(equalToConstant: 44)
        profileWidth.priority = UILayoutPriority(999)
        let backWidth = back.widthAnchor.constraint(greaterThanOrEqualToConstant: 44)
        backWidth.priority = UILayoutPriority(999)
        title.setContentCompressionResistancePriority(.defaultLow, for: .horizontal)
        NSLayoutConstraint.activate([
            leading.leadingAnchor.constraint(equalTo: layoutMarginsGuide.leadingAnchor),
            trailing.trailingAnchor.constraint(equalTo: layoutMarginsGuide.trailingAnchor),
            title.leadingAnchor.constraint(greaterThanOrEqualTo: leading.trailingAnchor, constant: 4),
            title.trailingAnchor.constraint(lessThanOrEqualTo: trailing.leadingAnchor, constant: -4),
            center, profileWidth, backWidth,
            back.heightAnchor.constraint(equalToConstant: 44), profile.heightAnchor.constraint(equalToConstant: 44),
            title.heightAnchor.constraint(equalToConstant: 44)
        ])
        pull.addTarget(self, action: #selector(pulled(_:)))
        pull.delaysTouchesEnded = false
        addGestureRecognizer(pull)
    }
    required init?(coder: NSCoder) { nil }

    @objc private func goBack() { window?.endEditing(true); action("back", [:]) }
    @objc private func openTitle() { action("title", [:]) }
    @objc private func openProfile() { window?.endEditing(true); action("profile", [:]) }
    override func gestureRecognizerShouldBegin(_ gesture: UIGestureRecognizer) -> Bool {
        guard gesture === pull else { return super.gestureRecognizerShouldBegin(gesture) }
        let v = pull.velocity(in: self)
        return v.y > abs(v.x)
    }
    @objc private func pulled(_ gesture: UIPanGestureRecognizer) {
        let delta = gesture.translation(in: self)
        if gesture.state == .ended && delta.y >= 90 && delta.y > abs(delta.x) { action("dump", [:]) }
    }

    func apply(_ data: [String: Any]) {
        let branded = data["branded"] as? Bool == true
        let backLabel = data["back"] as? String ?? ""
        let profileLabel = data["profile"] as? String ?? ""
        let heading = data["title"] as? String ?? ""
        // Older web payloads already inset the Search and Settings panels.
        let defaultInset: CGFloat = branded || !profileLabel.isEmpty ? 22 : 0
        directionalLayoutMargins = NSDirectionalEdgeInsets(top: 0, leading: (data["leading"] as? NSNumber).map { CGFloat($0.doubleValue) } ?? defaultInset,
            bottom: 0, trailing: (data["trailing"] as? NSNumber).map { CGFloat($0.doubleValue) } ?? defaultInset)
        brand.isHidden = !branded
        back.isHidden = branded || backLabel.isEmpty
        back.configuration?.title = backLabel
        title.isHidden = heading.isEmpty
        title.setTitle(heading, for: .normal)
        title.isUserInteractionEnabled = data["edits"] as? Bool == true
        title.accessibilityTraits = title.isUserInteractionEnabled ? .button : .staticText
        profile.isHidden = profileLabel.isEmpty
        profile.setTitle(data["initial"] as? String, for: .normal)
        profile.accessibilityLabel = profileLabel
        pull.isEnabled = data["dump"] as? Bool == true
    }
}

private final class ChatThreadButton: UIButton {
    private let action: ChatSurfaceAction
    private var style: String?

    init(action: @escaping ChatSurfaceAction) {
        self.action = action
        super.init(frame: .zero)
        addTarget(self, action: #selector(pressed), for: .touchUpInside)
    }
    required init?(coder: NSCoder) { nil }

    func apply(_ model: [String: Any]) {
        let nextStyle = model["style"] as? String
        let title = model["title"] as? String
        isEnabled = model["disabled"] as? Bool != true
        guard nextStyle != style || title != configuration?.title else { return }
        style = nextStyle
        let history = style == "history"
        var appearance: UIButton.Configuration = history ? .plain() : .tinted()
        appearance.title = title
        appearance.titleLineBreakMode = .byWordWrapping
        appearance.titleAlignment = .center
        appearance.baseForegroundColor = history ? .secondaryLabel : .label
        appearance.baseBackgroundColor = .secondarySystemBackground
        appearance.cornerStyle = .medium
        appearance.contentInsets = NSDirectionalEdgeInsets(top: 0, leading: 4, bottom: 0, trailing: 4)
        appearance.titleTextAttributesTransformer = UIConfigurationTextAttributesTransformer { incoming in
            var outgoing = incoming
            outgoing.font = UIFont.preferredFont(forTextStyle: history ? .footnote : .subheadline)
            return outgoing
        }
        if !history {
            appearance.image = UIImage(systemName: style == "upload" ? "square.and.arrow.up" : "mic")
            appearance.preferredSymbolConfigurationForImage = UIImage.SymbolConfiguration(textStyle: .subheadline)
            appearance.imagePadding = 6
        }
        configuration = appearance
        accessibilityLabel = title
        accessibilityIdentifier = "chat." + (style ?? "action")
    }

    @objc private func pressed() { action("press", [:]) }
}

// Inline controls move with the web document. WebKit owns the original tap,
// scroll, VoiceOver element and clipboard/media gesture. UIKit draws the face.
private final class ChatInlineButton: UIButton {
    private var lastModel: NSDictionary?
    private var measuredSize = CGSize.zero
    private var fits = false

    override init(frame: CGRect) {
        super.init(frame: frame)
        isUserInteractionEnabled = false
        isAccessibilityElement = false
        accessibilityElementsHidden = true
    }
    required init?(coder: NSCoder) { nil }

    func apply(_ data: [String: Any], size: CGSize) -> Bool {
        if measuredSize == size && lastModel?.isEqual(data as NSDictionary) == true { return fits }
        measuredSize = size
        lastModel = data as NSDictionary
        fits = false
        let style = data["appearance"] as? String
        let title = data["title"] as? String ?? ""
        let symbol = (data["symbol"] as? String).flatMap { UIImage(systemName: $0) }
        guard !title.isEmpty || symbol != nil else { return false }
        var face: UIButton.Configuration
        switch style {
        case "filled": face = .filled()
        case "tinted": face = .tinted()
        default: face = .plain()
        }
        face.title = style == "icon" ? nil : title
        face.subtitle = data["subtitle"] as? String
        face.image = symbol
        face.imagePadding = title.isEmpty || style == "icon" ? 0 : 6
        face.preferredSymbolConfigurationForImage = UIImage.SymbolConfiguration(textStyle: .body, scale: .medium)
        face.baseForegroundColor = style == "filled" ? .systemBackground : .label
        face.baseBackgroundColor = style == "filled" ? .label : .secondarySystemBackground
        face.cornerStyle = style == "icon" || style == "filled" ? .capsule : .medium
        face.contentInsets = NSDirectionalEdgeInsets(top: 0, leading: 4, bottom: 0, trailing: 4)
        face.titleLineBreakMode = .byWordWrapping
        face.titleAlignment = style == "menu" ? .leading : .center
        face.titleTextAttributesTransformer = UIConfigurationTextAttributesTransformer { incoming in
            var attributes = incoming
            attributes.font = UIFont.preferredFont(forTextStyle: .subheadline)
            return attributes
        }
        contentHorizontalAlignment = style == "menu" ? .leading : .center
        configuration = face
        isEnabled = data["disabled"] as? Bool != true
        isSelected = data["selected"] as? Bool == true
        isHighlighted = data["highlighted"] as? Bool == true
        // At large Dynamic Type sizes the original button can wrap naturally.
        // Leave it visible whenever the system face would cut off its content.
        let preferred = sizeThatFits(CGSize(width: size.width, height: .greatestFiniteMagnitude))
        fits = preferred.height <= size.height + 1 && preferred.width <= size.width + 1
        return fits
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
        backgroundColor = .clear
        pageReducesMotion = model["reduceMotion"] as? Bool ?? false
        reduceMotionChanged()
        setNeedsLayout()
    }
    @objc private func reduceMotionChanged() {
        let animate = !UIAccessibility.isReduceMotionEnabled && !pageReducesMotion
        guard motion != animate else { return }
        motion = animate
        layer.removeAnimation(forKey: "opacity")
        if animate {
            let fade = CABasicAnimation(keyPath: "opacity")
            fade.fromValue = 0.6
            fade.toValue = 1
            fade.duration = 0.6
            fade.autoreverses = true
            fade.repeatCount = .infinity
            layer.add(fade, forKey: "opacity")
        }
    }
    override func layoutSubviews() {
        super.layoutSubviews()
        // The three circles in willpowerlab-mark.svg have centres 3, 11, 19.
        let unit = min(bounds.width, bounds.height) / 22
        let ink = traitCollection.userInterfaceStyle == .dark ? UIColor.white : UIColor.black
        CATransaction.begin()
        CATransaction.setDisableActions(true)
        for (index, dot) in dots.enumerated() {
            let r = unit * (index == 1 ? 3.2 : 2.2)
            dot.frame = CGRect(x: bounds.midX + CGFloat(index - 1) * 8 * unit - r,
                               y: bounds.midY - r, width: 2 * r, height: 2 * r)
            dot.cornerRadius = r
            dot.backgroundColor = ink.cgColor
        }
        CATransaction.commit()
    }
}
