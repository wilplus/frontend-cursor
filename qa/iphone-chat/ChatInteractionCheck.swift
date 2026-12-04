import XCTest

final class ChatInteractionCheck: XCTestCase {
    @MainActor
    func testSpeakingAndReviewControls() {
        continueAfterFailure = false
        let app = XCUIApplication(bundleIdentifier: "com.willpowerlab.app")
        app.launch()
        let controls = app.links["Open conversation controls"]
        XCTAssertTrue(controls.waitForExistence(timeout: 45), app.debugDescription)
        controls.tap()
        let five = app.buttons["Five minutes"]
        XCTAssertTrue(five.waitForExistence(timeout: 15), app.debugDescription)
        five.tap()
        XCTAssertTrue(app.staticTexts["Selected Five minutes"].waitForExistence(timeout: 6))
        app.buttons["Choose date"].tap()
        let saveDate = app.buttons["Save speaking date"]
        XCTAssertTrue(saveDate.waitForExistence(timeout: 6))
        saveDate.tap()
        XCTAssertTrue(app.staticTexts["Speaking date and zone saved"].waitForExistence(timeout: 6), app.debugDescription)

        app.buttons["Slides"].tap()
        app.buttons["Next slide"].tap()
        XCTAssertTrue(app.staticTexts["On the closing slide"].waitForExistence(timeout: 6))
        app.buttons["Back"].firstMatch.tap()
        XCTAssertTrue(app.staticTexts["On the opening slide"].waitForExistence(timeout: 6))

        app.buttons["Take review"].tap()
        app.buttons["Take one"].tap()
        let play = app.buttons["Play practice excerpt"]
        XCTAssertTrue(play.waitForExistence(timeout: 6))
        play.tap()
        XCTAssertTrue(app.staticTexts["Clip started at its selected moment"].waitForExistence(timeout: 10), app.debugDescription)
        XCTAssertTrue(app.staticTexts["Clip stopped at its boundary"].waitForExistence(timeout: 10))
        app.buttons["Take one"].tap()
        XCTAssertFalse(play.exists)

        app.buttons["Ideal Text"].tap()
        app.buttons["More"].tap()
        let copy = app.descendants(matching: .any).matching(NSPredicate(format: "label == %@", "Copy the text")).firstMatch
        XCTAssertTrue(copy.waitForExistence(timeout: 6), app.debugDescription)
        copy.tap()
        XCTAssertTrue(app.staticTexts["Text reached the clipboard"].waitForExistence(timeout: 8), app.debugDescription)
        let edit = app.descendants(matching: .any).matching(NSPredicate(format: "label == %@", "Edit ideal text")).firstMatch
        XCTAssertTrue(edit.waitForExistence(timeout: 6))
        edit.tap()
        XCTAssertTrue(app.staticTexts["Edit the text"].waitForExistence(timeout: 6))
        app.buttons["Back to ideal text"].tap()
        XCTAssertTrue(app.buttons["More"].waitForExistence(timeout: 6))
    }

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
