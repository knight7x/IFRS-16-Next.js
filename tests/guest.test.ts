import test from 'node:test';
import assert from 'node:assert/strict';

// Run without credentials, even on a developer machine with services configured.
delete process.env.CLERK_SECRET_KEY;
delete process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
delete process.env.NEON_DATABASE_URL;
delete process.env.DATABASE_URL;
delete process.env.RESEND_API_KEY;

test('guest history cannot read or save server-side records', async () => {
  const { getCalculations, saveCalculation, renameCalculation, deleteCalculation } =
    await import('../app/actions');
  assert.deepEqual(await getCalculations(), []);
  assert.equal(await renameCalculation(1, 'Unit'), false);
  assert.equal(await deleteCalculation(1), false);
  assert.equal(await saveCalculation({ calcType: 'lessee', entityName: 'Example', inputs: {} }), false);
});

test('feedback rejects invalid submissions and reports unavailable delivery', async () => {
  const { POST } = await import('../app/api/contact/route');
  const submit = (message: string) =>
    POST(
      new Request('http://localhost/api/contact', {
        method: 'POST',
        body: JSON.stringify({ email: 'test@example.com', subject: 'Report a Bug', message }),
      }),
    );
  assert.equal((await submit('  ')).status, 400);
  assert.equal((await submit('Example')).status, 503);
});
