import XCTest

final class Flow: XCTestCase {
    @MainActor func testTabsAndCalculation() {
        let app = XCUIApplication()
        app.launch()
        XCTAssertTrue(app.buttons["Çalışma alanını aç"].waitForExistence(timeout: 15))
        app.tabBars.buttons["PDF"].tap()
        XCTAssertTrue(app.buttons["PDF seç"].waitForExistence(timeout: 5))
        app.tabBars.buttons["Yatırım"].tap()
        let price = app.textFields["Satış fiyatı"]
        XCTAssertTrue(price.waitForExistence(timeout: 5))
        price.tap()
        price.typeText("3000000")
        let rent = app.textFields["Aylık kira"]
        rent.tap()
        rent.typeText("15000")
        let result = app.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS '200' OR value CONTAINS '200'")).firstMatch
        XCTAssertTrue(result.waitForExistence(timeout: 5))
        XCTAssertFalse(app.staticTexts["Her iki alanı da sıfırdan büyük, noktasız tam sayı olarak girin."].exists)
    }
}
