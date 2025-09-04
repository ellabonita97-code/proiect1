# Proiect1 – Ferma Zmeura (React + Vite + Tailwind)

Aplicația internă pentru pontaj angajați, lăzi și rapoarte zilnice. Datele sunt salvate **per zi** în `localStorage` pe dispozitiv.

## Funcționalități
- Adăugare/ștergere angajați cu număr matricol
- Setare ore Start/Final individual + în masă (selectează toți/deselectează)
- Punctare lăzi pe formate (adăugare, ștergere, editare formate)
- Raport zilnic (pe angajat și total): lăzi + kg, ore lucrate
- Schimbare dată și vizualizare zile anterioare
- Persistență per zi în `localStorage`

## Rulare local
```bash
npm install
npm run dev
```

## Build producție
```bash
npm run build
npm run preview
```

## Deploy pe Vercel (prin GitHub)
1. Urcă acest folder într-un repository GitHub.
2. În Vercel → New Project → Import Git Repository → selectează repo-ul.
3. Setări (dacă nu sunt detectate automat):
   - Framework: **Vite**
   - Build command: `npm run build`
   - Output directory: `dist`
