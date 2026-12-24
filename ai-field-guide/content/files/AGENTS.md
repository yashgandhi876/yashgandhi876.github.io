# Commands
- Install: npm install
- Run one test file: npx vitest run path/to/file.test.ts
- Check types: npx tsc --noEmit

# How we work
- Use the error helpers in src/lib/errors.ts. Never throw plain text.
- src/legacy/ is still live, but don't copy its style into new code.

# Traps
- The integration tests need DATABASE_URL. See .env.example.
- Prices are stored in paise, not rupees.
