# HN Solver

**Daily Solutions to Hacker News Problems**

Every day, this project automatically:
1. Reads the Hacker News frontpage
2. Identifies the most interesting problem that can be solved with code
3. Uses Claude Code to autonomously build a web app solution
4. Publishes the solution to this repository
5. Deploys the latest solution to Vercel

## How It Works

```
HN Frontpage → Claude Selects Problem → Claude Code Builds Solution → Deploy
```

1. **Fetch**: The orchestrator fetches the top 30 stories from the HN API
2. **Select**: Claude analyzes each post and picks the most interesting solvable problem
3. **Build**: Claude Code runs headlessly to create a complete Next.js solution
4. **Document**: The solution is saved with metadata and the docs site is updated
5. **Deploy**: GitHub Actions commits the changes; Vercel auto-deploys

## Project Structure

```
hn-solver/
├── .github/workflows/     # Daily automation (9am UTC)
├── orchestrator/          # Node.js orchestration code
│   └── src/
│       ├── index.ts       # Main entry point
│       ├── fetch-hn.ts    # HN API client
│       ├── select-problem.ts  # Claude problem selector
│       ├── build-solution.ts  # Claude Code invoker
│       └── update-docs.ts     # Docs site generator
├── solutions/             # Daily solutions (YYYY-MM-DD folders)
├── docs/                  # GitHub Pages site
└── scripts/               # Build utilities
```

## Running Locally

```bash
# Install dependencies
cd orchestrator
npm install

# Set your API key
export ANTHROPIC_API_KEY=your_key_here

# Run the solver
npm start
```

## Configuration

### GitHub Secrets Required
- `ANTHROPIC_API_KEY` - Your Anthropic API key for Claude

### GitHub Pages
Enable GitHub Pages in your repo settings, pointing to the `docs/` folder.

### Vercel
Connect this repo to Vercel. It will automatically deploy the latest solution.

## Solutions Archive

View all solutions at the [GitHub Pages site](https://YOUR_USERNAME.github.io/hn-solver/).

Each solution includes:
- The original HN post that inspired it
- A working web application
- README explaining the problem and solution
- Metadata about the build process

## License

MIT
