import XCTest

final class Flow: XCTestCase {
    @MainActor func testPanelOpens() {
        let app = XCUIApplication()
        app.launch()
        let panel = app.webViews.firstMatch
        XCTAssertTrue(panel.waitForExistence(timeout: 30), "Mulkmatik paneli açılmadı")
        // Tanıtım sayfası değil, panel açılmalı; satın alma bağlantısı görünmemeli.
        XCTAssertTrue(app.staticTexts.containing(NSPredicate(format: "label CONTAINS 'Mulkmatik'")).firstMatch.waitForExistence(timeout: 30))
        XCTAssertFalse(app.links["Ücretsiz Dene"].exists)
        let shot = XCTAttachment(screenshot: app.screenshot())
        shot.lifetime = .keepAlways
        add(shot)
    }
}
