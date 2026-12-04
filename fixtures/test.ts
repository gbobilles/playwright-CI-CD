import { test as base, expect } from '@playwright/test';
import { TodoPage } from '../pages/TodoPage';

type Pages = {
  todoPage: TodoPage;
};

/**
 * Extend Playwright's test with page objects.
 * Import { test, expect } from here instead of '@playwright/test'.
 */
export const test = base.extend<Pages>({
  todoPage: async ({ page }, use) => {
    const todoPage = new TodoPage(page);
    await todoPage.goto();
    await use(todoPage);
  },
});

export { expect };
