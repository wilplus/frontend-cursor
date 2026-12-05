import XCTest

final class ChatInteractionCheck: XCTestCase {
    @MainActor
    private func systemControl(_ labels: [String], in app: XCUIApplication) -> XCUIElement? {
        let processes = [app, XCUIApplication(bundleIdentifier: "com.apple.springboard"),
                         XCUIApplication(bundleIdentifier: "com.apple.UIKitSystemApp")]
        let deadline = Date().addingTimeInterval(12)
        repeat {
            for process in processes where process.state != .notRunning {
                let predicate = NSPredicate(format: "label IN %@", labels)
                if let button = process.buttons.matching(predicate).allElementsBoundByIndex.first(where: { $0.isHittable }) { return button }
                if let item = process.descendants(matching: .any).matching(predicate).allElementsBoundByIndex.first(where: { $0.isHittable }) { return item }
            }
            RunLoop.current.run(until: Date().addingTimeInterval(0.25))
        } while Date() < deadline
        let shot = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        shot.name = "System UI after selecting " + labels.joined(separator: " or ")
        shot.lifetime = .keepAlways
        add(shot)
        for process in processes where process.state != .notRunning { print(process.debugDescription) }
        return nil
    }

    @MainActor
    private func launchChat() -> XCUIApplication {
        let app = XCUIApplication(bundleIdentifier: "com.willpowerlab.app")
        app.launch()
        XCTAssertTrue(app.wait(for: .runningForeground, timeout: 45), app.debugDescription)
        // SpringBoard exposes the app switcher's scaled preview during a slow launch.
        // Wait for the actual 44-point UIKit control before touching the screen.
        let files = app.buttons["Add files"].firstMatch
        let fullSize = XCTNSPredicateExpectation(predicate: NSPredicate { _, _ in
            files.exists && files.isHittable && files.frame.width >= 43
        }, object: nil)
        XCTAssertEqual(XCTWaiter.wait(for: [fullSize], timeout: 65), .completed, app.debugDescription)
        return app
    }

    @MainActor
    private func conversationControls(_ scene: String? = nil) -> XCUIApplication {
        continueAfterFailure = false
        let app = launchChat()
        XCTAssertTrue(app.staticTexts["Native editor ready"].waitForExistence(timeout: 60), app.debugDescription)
        let controls = app.buttons["Open conversation controls"]
        XCTAssertTrue(controls.waitForExistence(timeout: 45), app.debugDescription)
        let ready = app.staticTexts["Conversation controls ready"]
        for _ in 0..<3 {
            if ready.exists { break }
            if controls.exists && controls.isHittable { controls.tap() }
            if ready.waitForExistence(timeout: 10) { break }
        }
        XCTAssertTrue(ready.waitForExistence(timeout: 20), app.debugDescription)
        if let scene {
            app.buttons[scene].tap()
            XCTAssertTrue(app.staticTexts["Scene " + scene].waitForExistence(timeout: 8), app.debugDescription)
        }
        return app
    }

    @MainActor
    func testSpeakingSetupAndDate() {
        let app = conversationControls()
        let five = app.buttons["Five minutes"]
        XCTAssertTrue(five.waitForExistence(timeout: 15), app.debugDescription)
        five.tap()
        XCTAssertTrue(app.staticTexts["Selected Five minutes"].waitForExistence(timeout: 6), app.debugDescription)
        app.buttons["Choose date"].tap()
        let saveDate = app.buttons["Save speaking date"]
        XCTAssertTrue(saveDate.waitForExistence(timeout: 6), app.debugDescription)
        saveDate.tap()
        XCTAssertTrue(app.staticTexts["Speaking date and zone saved"].waitForExistence(timeout: 6), app.debugDescription)
    }

    @MainActor
    func testSlideNavigation() {
        let app = conversationControls("Slides")
        app.buttons["Next slide"].tap()
        XCTAssertTrue(app.staticTexts["On the closing slide"].waitForExistence(timeout: 6), app.debugDescription)
        app.buttons["Back"].firstMatch.tap()
        XCTAssertTrue(app.staticTexts["On the opening slide"].waitForExistence(timeout: 6), app.debugDescription)
    }

    @MainActor
    func testTakeReviewAndClipRange() {
        let app = conversationControls("Take review")
        app.buttons["Take one"].tap()
        let play = app.switches["Play practice excerpt"]
        XCTAssertTrue(play.waitForExistence(timeout: 6), app.debugDescription)
        play.tap()
        XCTAssertTrue(app.staticTexts["Clip started at its selected moment"].waitForExistence(timeout: 10), app.debugDescription)
        XCTAssertTrue(app.staticTexts["Clip stopped at its boundary"].waitForExistence(timeout: 10), app.debugDescription)
        app.buttons["Take one"].tap()
        XCTAssertFalse(play.exists)
    }

    @MainActor
    func testIdealTextClipboardAndEditor() {
        let app = conversationControls("Ideal Text")
        guard let more = systemControl(["More"], in: app) else { XCTFail("Missing Ideal Text menu"); return }
        more.tap()
        let copy = app.descendants(matching: .any).matching(NSPredicate(format: "label == %@", "Copy the text")).firstMatch
        XCTAssertTrue(copy.waitForExistence(timeout: 6), app.debugDescription)
        copy.tap()
        XCTAssertTrue(app.staticTexts["Text reached the clipboard"].waitForExistence(timeout: 8), app.debugDescription)
        let edit = app.descendants(matching: .any).matching(NSPredicate(format: "label == %@", "Edit ideal text")).firstMatch
        XCTAssertTrue(edit.waitForExistence(timeout: 6), app.debugDescription)
        edit.tap()
        XCTAssertTrue(app.staticTexts["Edit the text"].waitForExistence(timeout: 6), app.debugDescription)
        app.buttons["Back to ideal text"].tap()
        XCTAssertNotNil(systemControl(["More"], in: app))
    }

    @MainActor
    func testPickedFileIsStagedAndSentOnce() {
        continueAfterFailure = false
        let app = launchChat()
        XCTAssertTrue(app.staticTexts["Native editor ready"].waitForExistence(timeout: 45), app.debugDescription)
        app.buttons["Add files"].firstMatch.tap()
        guard let upload = systemControl(["Upload presentation"], in: app) else { XCTFail("Missing upload action"); return }
        upload.tap()
        let dismissed = XCTNSPredicateExpectation(predicate: NSPredicate(format: "exists == false"), object: upload)
        XCTAssertEqual(XCTWaiter.wait(for: [dismissed], timeout: 10), .completed)
        let browser = app.descendants(matching: .any).matching(NSPredicate(format: "identifier BEGINSWITH %@", "DOC.browsingRoot")).firstMatch
        XCTAssertTrue(browser.waitForExistence(timeout: 65), app.debugDescription)

        let file = app.cells.matching(NSPredicate(format: "label BEGINSWITH[c] %@", "Chat-check")).firstMatch
        if !file.waitForExistence(timeout: 2) {
            let browse = app.tabBars.buttons["Browse"]
            if browse.exists && browse.isHittable { browse.tap() }
            for location in ["On My iPhone", "Chat Fixtures"] {
                if file.exists && file.isHittable { break }
                let predicate = NSPredicate(format: "label == %@ OR label BEGINSWITH[c] %@", location, location + ",")
                let options = app.descendants(matching: .any).matching(predicate)
                if options.firstMatch.waitForExistence(timeout: 5),
                   let option = options.allElementsBoundByIndex.first(where: { $0.isHittable }) { option.tap() }
            }
        }
        if !file.waitForExistence(timeout: 5), let search = app.searchFields.allElementsBoundByIndex.first(where: { $0.isHittable }) {
            search.tap()
            search.typeText("Chat-check\n")
        }
        XCTAssertTrue(file.waitForExistence(timeout: 15), app.debugDescription)
        // In the Files icon layout, the cell's midpoint is its filename. Activate
        // the PDF thumbnail, the same target a person taps to choose the document.
        let thumbnail = file.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.24))
        thumbnail.tap()
        let staged = app.buttons["Remove attachment"]
        if !staged.waitForExistence(timeout: 4) && browser.exists {
            let confirm = app.buttons["Open"].firstMatch
            if confirm.exists && confirm.isHittable { confirm.tap() }
            else if file.exists && file.isHittable { thumbnail.doubleTap() }
        }
        if !staged.waitForExistence(timeout: 5) && file.exists && file.isHittable {
            file.press(forDuration: 1.0)
            let open = app.descendants(matching: .any).matching(NSPredicate(format: "label == %@", "Open")).firstMatch
            if open.exists && open.isHittable { open.tap() }
        }
        XCTAssertTrue(staged.waitForExistence(timeout: 18), app.debugDescription)
        XCTAssertTrue(app.staticTexts["Chat-check.pdf"].exists)
        XCTAssertTrue(app.staticTexts["No files sent"].exists)
        let send = app.buttons["Send"].firstMatch
        XCTAssertTrue(send.isHittable)
        send.tap()
        XCTAssertTrue(app.staticTexts["One file reached the conversation"].waitForExistence(timeout: 8), app.debugDescription)
        XCTAssertFalse(app.buttons["Remove attachment"].exists)
    }

    @MainActor
    func testNativeAttachmentActionAndPickerCancellation() {
        continueAfterFailure = false
        let app = launchChat()
        XCTAssertTrue(app.staticTexts["Native editor ready"].waitForExistence(timeout: 45), app.debugDescription)
        XCTAssertTrue(app.staticTexts["Native review ready"].waitForExistence(timeout: 15), app.debugDescription)
        app.buttons["Open test review"].tap()
        XCTAssertTrue(app.staticTexts["Review opened once"].waitForExistence(timeout: 8), app.debugDescription)

        let files = app.buttons["Add files"].firstMatch
        XCTAssertTrue(files.waitForExistence(timeout: 8), app.debugDescription)
        files.tap()
        guard let action = systemControl(["Open attachment action"], in: app) else { XCTFail("The native attachment choices did not open"); return }
        action.tap()
        XCTAssertTrue(app.staticTexts["Attachment action selected"].waitForExistence(timeout: 8), app.debugDescription)

        files.tap()
        guard let upload = systemControl(["Upload presentation"], in: app) else { XCTFail("Upload was absent from the native attachment menu"); return }
        upload.tap()
        let dismissed = XCTNSPredicateExpectation(predicate: NSPredicate(format: "exists == false"), object: upload)
        XCTAssertEqual(XCTWaiter.wait(for: [dismissed], timeout: 10), .completed, "The attachment sheet stayed open")
        let browser = app.descendants(matching: .any).matching(NSPredicate(format: "identifier BEGINSWITH %@", "DOC.browsingRoot")).firstMatch
        XCTAssertTrue(browser.waitForExistence(timeout: 65), app.debugDescription)
        guard let cancel = systemControl(["Cancel", "Anuluj", "Close", "Dismiss"], in: app) else { XCTFail("The document picker did not appear"); return }
        cancel.tap()
        XCTAssertTrue(app.textViews["Fixture message"].waitForExistence(timeout: 6), app.debugDescription)
    }

    @MainActor
    func testImageAttachmentOffersPhotos() {
        continueAfterFailure = false
        let app = launchChat()
        XCTAssertTrue(app.staticTexts["Native editor ready"].waitForExistence(timeout: 60), app.debugDescription)
        app.buttons["Open media conversation"].tap()
        XCTAssertTrue(app.staticTexts["Media conversation active"].waitForExistence(timeout: 8), app.debugDescription)
        let add = app.buttons["Add files"].firstMatch
        XCTAssertTrue(add.waitForExistence(timeout: 8), app.debugDescription)
        add.tap()
        let photo = app.buttons["Add a photo"].firstMatch
        XCTAssertTrue(photo.waitForExistence(timeout: 8), app.debugDescription)
        photo.tap()
        let library = systemControl(["Photo Library", "Photos", "Choose Photo", "Select Photos"], in: app)
        XCTAssertNotNil(library, app.debugDescription)
    }

    @MainActor
    func testNativeKeyboardKeepsOneUnsentDraft() {
        continueAfterFailure = false
        let app = launchChat()
        XCTAssertTrue(app.staticTexts["Native editor ready"].waitForExistence(timeout: 45), app.debugDescription)
        let composer = app.textViews["Fixture message"].firstMatch
        XCTAssertTrue(composer.waitForExistence(timeout: 8), app.debugDescription)
        composer.tap()
        XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout: 10), app.debugDescription)
        composer.typeText("Test draft")
        let complete = XCTNSPredicateExpectation(predicate: NSPredicate(format: "value == %@", "Test draft"), object: composer)
        XCTAssertEqual(XCTWaiter.wait(for: [complete], timeout: 10), .completed, app.debugDescription)
        XCTAssertTrue(app.staticTexts["Draft stored: Test draft"].waitForExistence(timeout: 10), app.debugDescription)
        XCTAssertTrue(app.keyboards.firstMatch.exists)
        let send = app.buttons.matching(identifier: "Send").allElementsBoundByIndex.filter { $0.isHittable }
        XCTAssertEqual(send.count, 1)
        // Blur the UIKit field, cancel the attachment sheet, then check the full text again.
        app.buttons["Add files"].firstMatch.tap()
        guard let cancel = systemControl(["Cancel"], in: app) else { XCTFail("The attachment sheet did not open"); return }
        cancel.tap()
        composer.tap()
        XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout: 10))
        XCTAssertEqual(composer.value as? String, "Test draft")
        // A tap in UITextView places its caret. Verify a single insertion there
        // and require the conversation to store exactly what UIKit displays.
        composer.typeText("!")
        let singleInsertion = XCTNSPredicateExpectation(predicate: NSPredicate { _, _ in
            guard let value = composer.value as? String else { return false }
            return value.count == "Test draft".count + 1 && value.replacingOccurrences(of: "!", with: "") == "Test draft"
        }, object: nil)
        XCTAssertEqual(XCTWaiter.wait(for: [singleInsertion], timeout: 10), .completed, app.debugDescription)
        guard let edited = composer.value as? String else { XCTFail("Missing edited draft"); return }
        XCTAssertTrue(app.staticTexts["Draft stored: " + edited].waitForExistence(timeout: 10), app.debugDescription)
        let capture = XCTAttachment(screenshot: app.screenshot())
        capture.name = "Unsent draft in the paired iPhone chat"
        capture.lifetime = .keepAlways
        add(capture)
    }
}
