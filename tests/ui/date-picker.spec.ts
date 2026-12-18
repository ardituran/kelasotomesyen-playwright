import { addDays, todayInJakarta, toIsoDate } from '../../src/data/products';
import { DatePicker, dayLabel, monthLabel } from '../../src/pages/date-picker';
import { ProductFormModal } from '../../src/pages/product-form-modal';
import { ProductsPage } from '../../src/pages/products-page';
import { expect, test } from '../fixtures';

test.describe('Custom datepicker', () => {
  test.beforeEach(async ({ page }) => {
    const products = new ProductsPage(page);
    await products.goto();
    await products.openCreateForm();
    await new ProductFormModal(page).expectOpen();
  });

  test('selecting a day updates the trigger label and the hidden ISO value', async ({
    page,
  }) => {
    const picker = new DatePicker(page);
    const target = addDays(todayInJakarta(), 1);

    const clicked = await picker.selectDate(target);

    expect(clicked).toBe(dayLabel(target));
    await expect(picker.popover).toBeHidden();
    await expect(picker.trigger).toContainText(clicked);
    await expect(picker.hiddenInput).toHaveValue(toIsoDate(target));
  });

  test('month navigation moves the calendar forward and back', async ({ page }) => {
    const picker = new DatePicker(page);
    await picker.open();

    const today = todayInJakarta();
    const nextMonth = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 1, 1));

    await expect(picker.monthHeading).toHaveText(monthLabel(today));

    await picker.nextMonthButton.click();
    await expect(picker.monthHeading).toHaveText(monthLabel(nextMonth));

    await picker.previousMonthButton.click();
    await expect(picker.monthHeading).toHaveText(monthLabel(today));
  });

  test('calendar opens on the current month and closes after choosing a day', async ({
    page,
  }) => {
    const picker = new DatePicker(page);
    const today = todayInJakarta();

    await picker.open();
    await expect(picker.monthHeading).toHaveText(monthLabel(today));

    await picker.selectDate(addDays(today, 2));

    await expect(picker.popover).toBeHidden();
  });
});
