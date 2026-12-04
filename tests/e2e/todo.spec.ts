import { test, expect } from '../../fixtures/test';
import { todoTitles } from '../../utils/data';

test.describe('Todo app', () => {
  test('loads the app @smoke', async ({ todoPage }) => {
    await todoPage.expectTitle(/TodoMVC/);
    await expect(todoPage.newTodo).toBeVisible();
  });

  test('adds todo items @smoke', async ({ todoPage }) => {
    const titles = todoTitles(3);
    await todoPage.add(...titles);
    await todoPage.expectItems(titles);
    await todoPage.expectCount(3);
  });

  test('completes an item @regression', async ({ todoPage }) => {
    const [first, second] = todoTitles(2);
    await todoPage.add(first, second);
    await todoPage.complete(first);

    await expect(todoPage.item(first)).toHaveClass(/completed/);
    await todoPage.expectCount(1);
  });

  test('filters active and completed @regression', async ({ todoPage }) => {
    const [a, b, c] = todoTitles(3);
    await todoPage.add(a, b, c);
    await todoPage.complete(b);

    await todoPage.filter('Active');
    await todoPage.expectItems([a, c]);

    await todoPage.filter('Completed');
    await todoPage.expectItems([b]);
  });

  test('deletes an item @regression', async ({ todoPage }) => {
    const [a, b] = todoTitles(2);
    await todoPage.add(a, b);
    await todoPage.remove(a);
    await todoPage.expectItems([b]);
  });

  test('clears completed items @regression', async ({ todoPage }) => {
    const titles = todoTitles(3);
    await todoPage.add(...titles);
    await todoPage.toggleAll.check();
    await todoPage.clearCompleted.click();
    await expect(todoPage.items).toHaveCount(0);
  });
});
