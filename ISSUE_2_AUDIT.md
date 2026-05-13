# Issue 2: Query Performance Audit

## N+1 Query Anti-Pattern Identified

### Affected Operations

**1. getPosts(10 posts):**
- Before: 31 queries (1 posts + 10×3 counts)
- After: 4 queries (1 posts + 1 likes + 1 comments + 1 isLiked)

**2. getUserPosts(10 posts):**
- Before: 32 queries (1 user + 1 posts + 10×3 counts)
- After: 5 queries (1 user + 1 posts + 1 likes + 1 comments + 1 isLiked)

**3. getBookmarkedPosts(10 posts):**
- Before: 41 queries (1 bookmarks + 10×4 details)
- After: 5 queries (1 bookmarks + 1 posts + 1 likes + 1 comments + 1 isLiked)

## Root Cause
Promise.all with per-item database queries instead of batch queries with WHERE IN

## Solution
Created enrichPosts() helper using GROUP BY aggregations and WHERE IN filters

## Prevention
All future post-list endpoints must use enrichPosts() helper
