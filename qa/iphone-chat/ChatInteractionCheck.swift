import XCTest

final class ChatInteractionCheck: XCTestCase {
    @MainActor
    func testNativeMenuPickerAndUnsentDraft() {
        continueAfterFailure = false
        let app = XCUIApplication(bundleIdentifier: "com.willpowerlab.app")
        app.launch()
        XCTAssertTrue(app.staticTexts["Native editor ready"].waitForExistence(timeout: 45), app.debugDescription)
        XCTAssertTrue(app.staticTexts["Native review ready"].waitForExistence(timeout: 15))
        app.buttons["Open test review"].tap()
        XCTAssertTrue(app.staticTexts["Review opened once"].waitForExistence(timeout: 8))

        let files = app.buttons["Add files"].firstMatch
        XCTAssertTrue(files.waitForExistence(timeout: 8))
        files.tap()
        let action = app.buttons["Open attachment action"].firstMatch
        XCTAssertTrue(action.waitForExistence(timeout: 8), app.debugDescription)
        action.tap()
        XCTAssertTrue(app.staticTexts["Attachment action selected"].waitForExistence(timeout: 8))

        files.tap()
        let upload = app.buttons["Upload presentation"].firstMatch
        XCTAssertTrue(upload.waitForExistence(timeout: 8))
        upload.tap()
        let cancel = app.buttons.matching(NSPredicate(format: "label IN %@", ["Cancel", "Anuluj", "Close", "Dismiss"])).firstMatch
        XCTAssertTrue(cancel.waitForExistence(timeout: 12), app.debugDescription)
        cancel.tap()

        let composer = app.textViews["Fixture message"].firstMatch
        XCTAssertTrue(composer.waitForExistence(timeout: 8))
        composer.tap()
        composer.typeText("Test draft")
        XCTAssertEqual(composer.value as? String, "Test draft")
        XCTAssertTrue(app.keyboards.firstMatch.exists)
        let send = app.buttons.matching(identifier: "Send").allElementsBoundByIndex.filter { $0.isHittable }
        XCTAssertEqual(send.count, 1)
        let capture = XCTAttachment(screenshot: app.screenshot())
        capture.name = "Unsent draft in the paired iPhone chat"
        capture.lifetime = .keepAlways
        add(capture)
    }
}
