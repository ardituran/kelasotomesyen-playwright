Feature: Manage products in the product lab

  Scenario: Create a product with a date from the calendar
    Given the product list is open
    When the user creates a product "bdd-create" with stock 4 and a date 10 days from today
    Then the product row "bdd-create" shows the status "Hampir Habis"

  Scenario: Edit an existing product
    Given a product "bdd-edit" exists
    And the product list is open
    When the user edits the product "bdd-edit" to name "bdd-edit-done" and price 25000
    Then the product row "bdd-edit-done" shows the price "25.000"

  Scenario: Delete a product with the confirm dialog
    Given a product "bdd-delete" exists
    And the product list is open
    When the user deletes the product "bdd-delete" and accepts the confirm dialog
    Then the product row "bdd-delete" is gone

  Scenario: Keep the product when the confirm dialog is dismissed
    Given a product "bdd-keep" exists
    And the product list is open
    When the user searches for the product "bdd-keep"
    And the user clicks delete on the product "bdd-keep" and dismisses the confirm dialog
    Then the product row "bdd-keep" is visible

  Scenario: Search for a term with no match
    Given the product list is open
    When the user searches for "no-product-matches-this"
    Then the product list shows the empty state "Belum ada produk yang cocok."

  Scenario: Filter the product list by category
    Given a product "bdd-book" exists in category "Books"
    And a product "bdd-toy" exists in category "Toys"
    And the product list is open
    When the user filters the list by category "Toys"
    And the user searches for the run tag
    Then the product row "bdd-toy" is visible
    And the product row "bdd-book" is not visible

  Scenario: Reject a product without a date
    Given the product form is open
    When the user submits a product "bdd-no-date" without a date
    Then the form shows the error "Harga, stok, dan tanggal tersedia wajib diisi"
    And the product form is still open
    When the user cancels the product form
    And the user searches for the product "bdd-no-date"
    Then the product list shows the empty state "Belum ada produk yang cocok."

  Scenario: Move the calendar to the next month and back
    Given the product form is open
    When the user moves the calendar forward one month
    Then the calendar shows the next month
    When the user moves the calendar back one month
    Then the calendar shows the current month

  Scenario Outline: Show the stock status at the boundary values
    Given a product "bdd-stock-<stock>" exists with stock <stock>
    And the product list is open
    When the user searches for the product "bdd-stock-<stock>"
    Then the product row "bdd-stock-<stock>" shows the status "<status>"

    Examples:
      | stock | status       |
      | 0     | Habis        |
      | 1     | Hampir Habis |
      | 9     | Hampir Habis |
      | 10    | Tersedia     |
