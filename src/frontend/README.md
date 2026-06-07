# Dama Evidence Frontend

Next.js 15 + TypeScript + Tailwind CSS + shadcn/ui

---

## Quick Start

### Using Docker (recommended)

```bash
# From project root
docker-compose up
```

Frontend will be available at `http://localhost:3000`

### Manual Setup

```bash
# Install dependencies
npm install

# Create environment file
echo "NEXT_PUBLIC_API_URL=http://localhost:8000" > .env.local

# Start dev server
npm run dev
```

Then open http://localhost:3000

---

## Project Structure

```
src/frontend/
├── src/
│   ├── app/                 # Next.js App Router
│   │   ├── layout.tsx       # Root layout
│   │   ├── page.tsx         # Home page
│   │   ├── login/           # Login page
│   │   ├── auth/            # OAuth callback
│   │   └── dashboard/       # Main app routes
│   │       ├── page.tsx     # Projects list
│   │       └── [projectId]/ # Project-specific pages
│   │           ├── layout.tsx
│   │           ├── page.tsx (overview)
│   │           ├── screening/page.tsx
│   │           ├── extraction/page.tsx
│   │           ├── conflicts/page.tsx
│   │           ├── analysis/page.tsx
│   │           ├── chat/page.tsx
│   │           ├── fulltext/page.tsx
│   │           ├── prisma/page.tsx
│   │           ├── protocol/page.tsx
│   │           ├── import/page.tsx
│   │           ├── graphical/page.tsx
│   │           ├── manuscript/page.tsx
│   │           ├── poster/page.tsx
│   │           ├── radar/page.tsx
│   │           └── latex/page.tsx
│   ├── components/          # React components
│   │   ├── Gate.tsx         # Password gate
│   │   └── layout/
│   │       ├── Sidebar.tsx
│   │       ├── ThemeToggle.tsx
│   │       └── ModulePreview.tsx
│   ├── contexts/            # React contexts
│   │   └── auth.tsx         # Auth state
│   └── lib/                 # Utilities
│       ├── api.ts           # API client
│       ├── cn.ts            # Tailwind class merger
│       └── mock.ts          # Mock data
├── public/                  # Static assets
├── package.json
├── tsconfig.json
└── next.config.ts
```

---

## Available Scripts

### Development
```bash
npm run dev      # Start dev server (http://localhost:3000)
npm run dev:ip   # Start with custom host:port
```

### Production
```bash
npm run build    # Build for production
npm start        # Start production server
```

### Code Quality
```bash
npm run lint     # Run ESLint
npm run type-check  # Run TypeScript
```

---

## Environment Variables

Create `.env.local`:

```env
# Backend API URL (required)
NEXT_PUBLIC_API_URL=http://localhost:8000

# Optional: Google OAuth
NEXT_PUBLIC_GOOGLE_CLIENT_ID=

# Optional: Feature flags
NEXT_PUBLIC_ENABLE_CHAT=true
NEXT_PUBLIC_ENABLE_GRADE=false
```

---

## Key Features

### Pages

- **Login** — Simple auth page
- **Dashboard** — Project list and creation
- **Screening** — Blinded title/abstract review with mandatory exclusion reasons
- **Extraction** — PICO/PICOTT-based data extraction
- **Conflicts** — Review disagreements with AI-assisted resolution
- **Analysis** — Results summary and statistics
- **Full-text** — PDF viewer with highlights and AI chat
- **PRISMA** — Auto-generated flow diagram
- **Graphical** — Visualizations (forest plot, network meta-analysis)
- **Protocol** — Structured protocol editor
- **Manuscript** — Draft manuscript generation
- **Poster** — Presentation slide generation
- **Radar** — Risk of bias visualization

---

## Component System

We use shadcn/ui for consistent UI:

```tsx
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent } from "@/components/ui/dialog"

export function MyComponent() {
  return (
    <Button onClick={() => alert("Hello!")}>
      Click me
    </Button>
  )
}
```

To add a new shadcn component:

```bash
npx shadcn-ui@latest add [component-name]
# e.g., npx shadcn-ui@latest add table
```

---

## API Integration

Use the API client in `lib/api.ts`:

```tsx
import { apiClient } from "@/lib/api"

export async function MyComponent() {
  const projects = await apiClient.get("/projects/")
  
  return (
    <ul>
      {projects.map(p => <li key={p.id}>{p.name}</li>)}
    </ul>
  )
}
```

---

## State Management

We use React Context for auth state:

```tsx
import { AuthProvider, useAuth } from "@/contexts/auth"

function App() {
  return (
    <AuthProvider>
      <MyComponent />
    </AuthProvider>
  )
}

function MyComponent() {
  const { user, isLoading } = useAuth()
  
  if (isLoading) return <div>Loading...</div>
  return <div>Hello, {user?.name}</div>
}
```

---

## Styling

Tailwind CSS + shadcn/ui classes:

```tsx
<div className="flex items-center justify-between p-4 rounded-lg border border-gray-200">
  <h2 className="text-lg font-semibold">Title</h2>
  <Button variant="outline" size="sm">Cancel</Button>
</div>
```

---

## Testing

Currently minimal test setup. To add tests:

```bash
npm install --save-dev vitest @testing-library/react
```

Then create `__tests__/MyComponent.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react"
import { MyComponent } from "@/components/MyComponent"

describe("MyComponent", () => {
  it("renders", () => {
    render(<MyComponent />)
    expect(screen.getByText("Hello")).toBeInTheDocument()
  })
})
```

---

## Deployment

### Vercel (recommended)

```bash
npm install -g vercel
vercel
```

### Docker

```dockerfile
FROM node:18-alpine AS builder
WORKDIR /app
COPY . .
RUN npm install && npm run build

FROM node:18-alpine
WORKDIR /app
COPY --from=builder /app/.next ./.next
COPY package*.json ./
RUN npm ci --production
EXPOSE 3000
CMD ["npm", "start"]
```

---

## Troubleshooting

### "Cannot find module '@/components/ui/...'

Make sure you've added the component:

```bash
npx shadcn-ui@latest add button
```

### "NEXT_PUBLIC_API_URL not set"

Create `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

### "TypeError: fetch failed"

Check:
1. Backend is running (`http://localhost:8000/health`)
2. CORS is configured correctly in backend
3. `NEXT_PUBLIC_API_URL` points to the right backend URL

### "Port 3000 already in use"

```bash
npm run dev -- -p 3001  # Use port 3001 instead
```

---

## Performance Tips

- Images: Use `next/image` for automatic optimization
- Code splitting: Dynamic imports with `next/dynamic`
- Bundle analysis: `npm run build && next/standalone` 
- Caching: Set proper Cache-Control headers

---

## Contributing

See [CLAUDE.md](../../CLAUDE.md) for contribution guidelines.

---

**Questions?** Contact: fer.damas96@gmail.com
