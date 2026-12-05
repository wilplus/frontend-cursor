import UIKit

struct ChatMenuItem: Equatable {
    let id: String
    let title: String
    let symbol: String?
    let destructive: Bool

    init?(_ data: [String: Any]) {
        guard let id = data["id"] as? String, let title = data["title"] as? String,
              !id.isEmpty, !title.isEmpty else { return nil }
        self.id = id
        self.title = title
        symbol = data["symbol"] as? String
        destructive = data["destructive"] as? Bool == true
    }
}

/// Keep the keyboard's first responder in place while UIKit handles the menu's touches.
final class ChatMenuButton: UIButton {
    var pressed: (() -> Void)?
    private weak var openMenu: ChatControlMenu?

    override init(frame: CGRect) {
        super.init(frame: frame)
        addTarget(self, action: #selector(activate), for: .touchUpInside)
    }
    required init?(coder: NSCoder) { nil }

    @objc private func activate() { if isEnabled { pressed?() } }
    override func accessibilityActivate() -> Bool {
        guard isEnabled, pressed != nil else { return false }
        activate()
        return true
    }

    func show(_ items: [ChatMenuItem], above: Bool, select: @escaping (ChatMenuItem) -> Void) {
        guard let window, !items.isEmpty else { return }
        if let openMenu, openMenu.superview != nil { openMenu.dismiss(); return }
        for case let other as ChatControlMenu in window.subviews { other.dismiss() }
        let menu = ChatControlMenu(anchor: self, items: items, above: above, select: select)
        openMenu = menu
        menu.frame = window.bounds
        menu.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        window.addSubview(menu)
        menu.layoutIfNeeded()
        UIAccessibility.post(notification: .layoutChanged, argument: menu.firstChoice)
    }

    fileprivate func menuDidDismiss(_ menu: UIView) {
        if openMenu === menu { openMenu = nil }
    }

    func updateOpenMenu(_ items: [ChatMenuItem]) { openMenu?.update(items) }
    override func didMoveToWindow() {
        super.didMoveToWindow()
        if window == nil { openMenu?.dismiss() }
    }
}

private final class ChatControlMenu: UIView {
    private weak var anchor: ChatMenuButton?
    private let above: Bool
    private let select: (ChatMenuItem) -> Void
    private let outside = UIControl()
    private let card = UIView()
    private let scroll = UIScrollView()
    private let stack = UIStackView()
    private var items: [ChatMenuItem] = []
    var firstChoice: UIView? { stack.arrangedSubviews.first }

    init(anchor: ChatMenuButton, items: [ChatMenuItem], above: Bool, select: @escaping (ChatMenuItem) -> Void) {
        self.anchor = anchor
        self.above = above
        self.select = select
        super.init(frame: .zero)
        accessibilityViewIsModal = true
        accessibilityIdentifier = "chat.controlMenu"
        outside.addTarget(self, action: #selector(dismiss), for: .touchUpInside)
        outside.isAccessibilityElement = false
        addSubview(outside)
        card.backgroundColor = .secondarySystemGroupedBackground
        card.layer.cornerRadius = 14
        card.layer.shadowOpacity = 0.18
        card.layer.shadowRadius = 12
        card.layer.shadowOffset = CGSize(width: 0, height: 3)
        addSubview(card)
        scroll.layer.cornerRadius = 14
        scroll.clipsToBounds = true
        scroll.contentInsetAdjustmentBehavior = .never
        card.addSubview(scroll)
        stack.axis = .vertical
        scroll.addSubview(stack)
        NotificationCenter.default.addObserver(self, selector: #selector(dismiss), name: UIApplication.willResignActiveNotification, object: nil)
        update(items)
    }
    required init?(coder: NSCoder) { nil }
    deinit { NotificationCenter.default.removeObserver(self) }

    func update(_ next: [ChatMenuItem]) {
        guard !next.isEmpty else { dismiss(); return }
        guard next != items else { return }
        items = next
        stack.arrangedSubviews.forEach { $0.removeFromSuperview() }
        for item in next {
            var face = UIButton.Configuration.plain()
            face.title = item.title
            face.image = item.symbol.flatMap { UIImage(systemName: $0) }
            face.imagePadding = 10
            face.baseForegroundColor = item.destructive ? .systemRed : .label
            face.contentInsets = NSDirectionalEdgeInsets(top: 10, leading: 14, bottom: 10, trailing: 14)
            let button = UIButton(configuration: face, primaryAction: UIAction { [weak self] _ in
                guard let self, self.items.contains(item), self.anchor?.window != nil else { return }
                self.dismiss()
                self.select(item)
            })
            button.accessibilityLabel = item.title
            button.contentHorizontalAlignment = .leading
            button.heightAnchor.constraint(greaterThanOrEqualToConstant: 44).isActive = true
            stack.addArrangedSubview(button)
        }
        setNeedsLayout()
    }

    override func layoutSubviews() {
        super.layoutSubviews()
        guard let anchor, anchor.window === window, let window else { dismiss(); return }
        outside.frame = bounds
        var space = safeAreaLayoutGuide.layoutFrame.insetBy(dx: 8, dy: 6)
        let host = window.rootViewController?.viewIfLoaded ?? window
        let keyboard = host.convert(host.keyboardLayoutGuide.layoutFrame, to: self)
        if keyboard.height > host.safeAreaInsets.bottom + 1 {
            space.size.height = max(0, min(space.maxY, keyboard.minY - 6) - space.minY)
        }
        guard space.width > 0, space.height > 0 else { return }
        let source = anchor.convert(anchor.bounds, to: self)
        let widest = stack.arrangedSubviews.map { $0.intrinsicContentSize.width }.max() ?? 0
        let width = min(space.width, max(180, ceil(widest)))
        let natural = stack.systemLayoutSizeFitting(CGSize(width: width, height: 0),
            withHorizontalFittingPriority: .required, verticalFittingPriority: .fittingSizeLevel).height
        let upper = max(0, source.minY - space.minY - 6)
        let lower = max(0, space.maxY - source.maxY - 6)
        let useUpper = above ? upper >= natural || upper >= lower : lower < natural && upper > lower
        let height = min(natural, useUpper ? upper : lower)
        let x = above ? source.minX : source.maxX - width
        card.frame = CGRect(x: min(max(space.minX, x), space.maxX - width),
            y: useUpper ? source.minY - height - 6 : source.maxY + 6, width: width, height: height).integral
        scroll.frame = card.bounds
        stack.frame = CGRect(x: 0, y: 0, width: width, height: natural)
        scroll.contentSize = stack.bounds.size
        scroll.isScrollEnabled = natural > height
    }

    @objc func dismiss() {
        guard superview != nil else { return }
        anchor?.menuDidDismiss(self)
        removeFromSuperview()
        if let anchor, anchor.window != nil { UIAccessibility.post(notification: .layoutChanged, argument: anchor) }
    }
    override func accessibilityPerformEscape() -> Bool { dismiss(); return true }
}
