import XCTest

final class ChatInteractionCheck: XCTestCase {
    @MainActor
    private func waitFor(_ condition: @escaping () -> Bool, _ why: String, timeout: TimeInterval = 10) {
        let expected = XCTNSPredicateExpectation(predicate: NSPredicate { _, _ in condition() }, object: nil)
        XCTAssertEqual(XCTWaiter.wait(for: [expected], timeout: timeout), .completed, why)
    }

    @MainActor
    private func capture(_ name: String, _ app: XCUIApplication) {
        let attachment = XCTAttachment(screenshot: app.screenshot())
        attachment.name = name
        attachment.lifetime = .keepAlways
        add(attachment)
    }

    @MainActor
    func testColdLaunchKeyboardAndInteractiveBack() {
        continueAfterFailure = false
        let app = XCUIApplication(bundleIdentifier: "com.willpowerlab.app")
        app.launch()
        let row = app.tables.firstMatch.descendants(matching: .any).matching(NSPredicate(format: "label == %@", "Practice session")).firstMatch
        waitFor({ row.exists && row.isHittable && row.frame.width > 250 }, "Open the full-size native chat list", timeout: 65)
        XCTAssertTrue(app.staticTexts["One launch handoff"].waitForExistence(timeout: 12), app.debugDescription)
        capture("Chat list", app)
        row.tap()
        let editor = app.textViews["Message"].firstMatch
        waitFor({ editor.exists && editor.isHittable }, "The thread has a native editor")
        editor.tap()
        let keyboard = app.keyboards.firstMatch
        XCTAssertTrue(keyboard.waitForExistence(timeout: 10), app.debugDescription)
        editor.typeText("Keep this draft")
        capture("Native keyboard and draft", app)
        func point(_ x: CGFloat, _ y: CGFloat) -> XCUICoordinate {
            app.coordinate(withNormalizedOffset: CGVector(dx: x, dy: y))
        }
        point(0.55, 0.34).tap()
        waitFor({ !keyboard.exists }, "A tap on the conversation hides the keyboard")
        XCTAssertEqual(editor.value as? String, "Keep this draft")
        editor.tap()
        XCTAssertTrue(keyboard.waitForExistence(timeout: 8))
        point(0.55, 0.24).press(forDuration: 0.07, thenDragTo: point(0.55, 0.43),
                                withVelocity: .slow, thenHoldForDuration: 0.12)
        waitFor({ !keyboard.exists }, "Dragging down hides the keyboard")
        capture("Conversation after dismissal", app)
        point(0.004, 0.51).press(forDuration: 0.06, thenDragTo: point(0.18, 0.51),
                                withVelocity: .slow, thenHoldForDuration: 0.50)
        waitFor({ editor.exists && editor.isHittable && editor.value as? String == "Keep this draft" },
                "Cancelling Back preserves the full conversation and draft")
        editor.tap()
        XCTAssertTrue(keyboard.waitForExistence(timeout: 8))
        point(0.004, 0.36).press(forDuration: 0.06, thenDragTo: point(0.72, 0.36),
                                withVelocity: .slow, thenHoldForDuration: 0.60)
        waitFor({ row.exists && row.isHittable && !editor.exists && !keyboard.exists },
                "Completing Back closes the thread, composer and keyboard")
        row.tap()
        waitFor({ editor.exists && editor.isHittable && editor.value as? String == "Keep this draft" },
                "Reopening the conversation restores the unsent draft")
    }
}
