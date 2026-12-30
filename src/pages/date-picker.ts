import { expect, Locator, Page } from '@playwright/test';

export const INDONESIAN_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

/** The datepicker labels each day button with a full Indonesian date, for example "24 Desember 2026". */
export function dayLabel(date: Date): string {
  return `${date.getUTCDate()} ${INDONESIAN_MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

// Builds the month heading label, for example "Desember 2026".
export function monthLabel(date: Date): string {
  return `${INDONESIAN_MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

/**
 * The product form does not use an input[type=date]. It renders a custom
 * popover calendar, so picking a date means opening a dialog and clicking a
 * day button by its accessible name.
 */
export class DatePicker {
  readonly trigger: Locator;
  readonly popover: Locator;
  readonly hiddenInput: Locator;
  readonly monthHeading: Locator;
  readonly previousMonthButton: Locator;
  readonly nextMonthButton: Locator;

  constructor(private readonly page: Page) {
    this.trigger = page.locator('#available_date');
    this.popover = page.locator('.datepicker-popover');
    this.hiddenInput = page.locator('#available_date_value');
    this.monthHeading = page.locator('.datepicker-popover .calendar-month');
    this.previousMonthButton = this.popover.getByRole('button', { name: 'Bulan sebelumnya' });
    this.nextMonthButton = this.popover.getByRole('button', { name: 'Bulan berikutnya' });
  }

  // Opens the popover only when it is still closed.
  async open(): Promise<void> {
    if (!(await this.popover.isVisible())) {
      await this.trigger.click();
    }
    await expect(this.popover).toBeVisible();
  }

  dayButton(date: Date): Locator {
    const label = dayLabel(date);
    // Day cells carry role="gridcell", so they are matched by aria-label.
    // Today carries a suffix (", hari ini"), hence the prefix fallback.
    return this.popover.locator(
      `button.calendar-day[aria-label="${label}"], button.calendar-day[aria-label^="${label}, "]`,
    );
  }

  /**
   * Opens the calendar, walks forward to the target month, then clicks the day.
   * Returns the label that was clicked so tests can assert the trigger text.
   */
  async selectDate(date: Date): Promise<string> {
    await this.open();

    const targetMonth = monthLabel(date);
    for (let step = 0; step < 24; step += 1) {
      const current = (await this.monthHeading.innerText()).trim();
      if (current === targetMonth) break;
      if (step === 23) {
        throw new Error(`Could not reach ${targetMonth} in the datepicker`);
      }
      await this.nextMonthButton.click();
    }

    await this.dayButton(date).click();
    return dayLabel(date);
  }
}
