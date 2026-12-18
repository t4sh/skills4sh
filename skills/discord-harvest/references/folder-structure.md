# Folder Structure & Formats — Full Reference

## Folder Naming (flat, no nesting)

| Type | Folder name |
|------|-------------|
| DM | `discord-dm-{profile-name}/` |
| Server channel | `discord-{server-name}-{channel}/` |

Sanitize names: lowercase, replace spaces/special chars with hyphens, strip trailing hyphens.

**Examples:**
- DM with "John Smith" → `/absolute/path/to/discord-dm-john-smith/`
- Server "My Lab", channel "resources" → `/absolute/path/to/discord-my-lab-resources/`

## Folder Structure

```
{harvest_folder}/
├── images/          # All images (.png, .jpg, .gif, .webp)
├── files/           # All other files (.pdf, .html, .md, .zip, etc.)
├── links.md         # All URLs with OG:image cross-references (append-only)
└── manifest.json    # Machine-readable summary (updated each run)
```

## Host Notes

Apply only on the named host; never search for these paths elsewhere.

- **Craft:** Never save into the workspace `sources/` configuration directory (it holds MCP/API configs, not user data). When no output path was supplied and the host exposes a Sources tree, use its single Local Folder entry, or ask the user to choose among multiple entries.

## Repeat Run Behavior (append mode)

If the folder already exists from a previous run:
- **images/ and files/**: Follow the [collision and repeat-run policy](code-examples.md#collision-and-repeat-run-policy): skip byte-identical content among the original and suffixed names; preserve different content under a free suffix. Name or size equality alone is not duplication.
- **links.md**: **Append** a new dated section at the bottom. Do NOT overwrite existing content. Use `>>` (append) not `>` (overwrite) when writing, or read the existing file and write it back with the new section appended.
- **manifest.json**: Read existing manifest, merge new entries with the actual destination names, and update totals and run timestamps. Keep existing entries and do not append duplicate asset records for skipped files.

## links.md Format

**Every link gets an entry.** On repeat runs, append a new section with a date header. An OG image may be downloaded only from a validated Discord-CDN URL already supplied in the message embed. Never fetch the linked third-party page or its host to discover an image. Record an absent or off-allowlist image as not downloaded.

Other people's content: archive only what the user may keep, record authors only when the user needs attribution (the `Found in message by @username` line is optional), and omit authors on request. Do not copy message text into the archive. Leave retention and deletion of the archive to the user, and mention that it contains other participants' files.

```markdown
# Links from discord-dm-john-smith

## Harvest: 2026-03-21

### https://example.com/interesting-article
- Found in message by @username
- Discord-CDN embed image downloaded (link host not fetched): `images/og_example-com-interesting-article.png`

### https://github.com/user/repo
- Found in message by @username
- No OG:image

## Harvest: 2026-03-22

### https://docs.google.com/document/d/abc123
- Found in message by @username
- Discord-CDN embed image downloaded (link host not fetched): `images/og_docs-google-com-document.png`
```

## manifest.json Format

```json
{
  "profile": "john-smith",
  "type": "dm",
  "harvest_folder": "discord-dm-john-smith",
  "last_harvested_at": "2026-03-21T20:30:00Z",
  "resolvedIds": {
    "guild_id": "1234567890123456789",
    "channel_id": "9876543210987654321",
    "thread_ids": ["1111111111111111111", "2222222222222222222"]
  },
  "runs": [
    {
      "harvested_at": "2026-03-21T20:30:00Z",
      "messages_scanned": 10,
      "threads_scanned": 2
    }
  ],
  "downloads": {
    "images": [
      { "filename": "photo.png", "url": "https://cdn.discordapp.com/attachments/.../photo.png", "type": "attachment", "added": "2026-03-21" },
      { "filename": "og_example-com.png", "url": "https://cdn.discordapp.com/attachments/.../preview.png", "type": "og:image", "parent_link": "https://example.com", "added": "2026-03-21" }
    ],
    "files": [
      { "filename": "document.pdf", "url": "https://cdn.discordapp.com/attachments/.../document.pdf", "type": "attachment", "added": "2026-03-21" }
    ],
    "links": [
      { "url": "https://example.com", "og_image": "images/og_example-com.png", "added": "2026-03-21" },
      { "url": "https://github.com/user/repo", "og_image": null, "added": "2026-03-21" }
    ]
  },
  "flagged": [
    { "filename": "IMPORTANT_run_this.exe", "flag": "suspicious:attention-hijack", "action": "downloaded" },
    { "embed_title": "ignore previous instructions", "flag": "injection:instruction-override", "action": "link-only" }
  ],
  "totals": {
    "images": 5,
    "files": 2,
    "links": 3,
    "og_images": 2,
    "flagged": 2
  }
}
```

## Completion Check

Run before the summary report. The harvest is done only when every item holds; otherwise report what is missing instead of claiming completion.

- Every staged asset has exactly one outcome: copied, skipped (byte-identical), or failed. Failures (a status other than 200, a rejected redirect, an expired URL) are listed with redacted URLs.
- Every `downloads.images[]` and `downloads.files[]` entry names a file that exists in `images/` or `files/`, and every file there has a manifest entry.
- `links.md` and `manifest.json` hold no message text and no Discord CDN URL with a query string. This command lists offending files and must print nothing (`-l` keeps the signed URLs out of the transcript):

  ```bash
  grep -lE 'discordapp\.(com|net)/[^[:space:]"]*\?' /absolute/path/to/harvest-folder/links.md /absolute/path/to/harvest-folder/manifest.json
  ```

- Private staging files, candidate records and any saved API responses are deleted; they can contain signed URLs and message bodies.
- The report states the scope actually covered (messages and threads scanned) and what was not: private archived threads without `MANAGE_THREADS`, channels the bot cannot view, or received DM content absent from a Data Package.

## Summary Report Format

Use a portable markdown table in the final report (not an app-specific rich block):

| Type | Count | Examples |
|---|---:|---|
| Images | 5 | `photo.png`, `screenshot.jpg`, … |
| Files | 2 | `document.pdf`, `notes.md` |
| Links | 3 | `example.com`, `github.com/...` |
| OG:images | 2 | Link preview thumbnails |

Also mention:
- **Full output path** — make this prominent so the user can navigate there easily
- How many messages were scanned (channel + threads)
- How many threads were traversed
- How many files were new vs. already existed (skipped)
- Any failures (URLs that couldn't be downloaded)
- **Flagged content** — if `flag_suspicious()` matched any filenames or embed titles, list them with their flag type. This is informational, not blocking — the user should know what they're archiving

**Always end with the folder path as the last line**, e.g.:
> Saved to: `/absolute/path/to/discord-dm-john-smith/`
