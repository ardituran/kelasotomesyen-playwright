Feature: Sign in to the product lab

  Scenario: Sign in with a valid account
    Given the login page is open
    When the user signs in with a valid account
    Then the product list is visible

  Scenario: Sign in with a wrong password
    Given the login page is open
    When the user signs in with a wrong password
    Then the login page shows the error "Invalid login credentials"
    And the login page is visible

  Scenario: Sign out returns to the login page
    Given the product list is open
    When the user signs out
    Then the login page is visible
