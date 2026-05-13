# Issue 4: Test Infrastructure Audit

## API Handler Tests - Coverage
**Tested**: auth, posts, comments, likes, admin (5 handlers)
**Missing**: bookmarks, follows, notifications, search (4 handlers)

## Service Layer Tests  
**Tested**: posts.service (via __tests__)
**Missing**: Most services have no unit tests

## E2E Tests (Client Apps)
**User app**: 8 test files covering core UI components
**Admin app**: 1 test file (auth only)

## Test Isolation Issues
**CRITICAL**: Shared database between tests
- No cleanup between test runs in many files
- Tests can fail based on execution order
- Database state leaks between tests

## Test Helper Quality
Located: apps/api/src/grpc/handlers/__tests__/helpers.ts
Good: createTestUser, createTestPost utilities
Missing: Database reset/cleanup utilities

## Recommendations
1. Add missing handler tests (bookmarks, follows, notifications, search)
2. Add service-layer tests for auth, users, bookmarks services  
3. Implement test database isolation
4. Add cleanup in afterEach hooks consistently
