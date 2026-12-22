Feature: Manage products in the product lab

  Scenario: Create a product with a date from the calendar
    Given the product list is open
    When the user creates a product "bdd-create" with stock 4 and a date 10 days from today
    Then the product row "bdd-create" shows the status "Hampir Habis"

  Scenario: Search for a term with no match
    Given the product list is open
    When the user searches for "no-product-matches-this"
    Then the product list shows the empty state "Belum ada produk yang cocok."

  Scenario: Delete a product with the confirm dialog
    Given a product "bdd-delete" exists
    And the product list is open
    When the user deletes the product "bdd-delete" and accepts the confirm dialog
    Then the product row "bdd-delete" is gone
