# WordPress Orbit Label Animation

Een dynamische label animatie voor WordPress waarbij labels in een cirkel/ellips worden gepositioneerd met een vloeiende animatie-effect.

## Functionaliteit

- **Dynamische positionering**: Labels worden automatisch verdeeld over een ellips met 1 label bovenaan, 1 onderaan en de rest verdeeld over links en rechts
- **Anti-overlap systeem**: Intelligente gap-berekening zorgt ervoor dat labels nooit over elkaar heen vallen
- **Responsive design**: Volledig responsive met speciale optimalisaties voor:
  - Desktop (breed scherm)
  - Mobile portrait (staand)
  - Mobile landscape (liggend met horizontale ellips)
- **Adaptieve container**: Container hoogte past automatisch aan op basis van aantal labels (alleen in landscape)
- **Vloeiende animaties**: Labels verschijnen eerst in het centrum en bewegen daarna naar hun eindpositie
- **Automatische detectie**: Gebruikt Intersection Observer om animaties alleen te starten wanneer de orbit zichtbaar is
- **Multiple orbits**: Ondersteunt meerdere onafhankelijke orbit-animaties op één pagina

## Bestanden

- `label-orbit.js` - Hoofdlogica voor animatie en positionering
- `label-orbit.css` - Styling en responsive breakpoints
- `index.html` - Voorbeeld implementatie met twee orbits

## WordPress Implementatie

### Stap 1: CSS en JavaScript toevoegen

1. Ga naar WordPress Dashboard
2. Ga naar **Weergave** → **Aanpassen** (of **Appearance** → **Customize**)
3. Klik op **Aangepaste code toevoegen** (Additional CSS)
4. Plak de volledige inhoud van `label-orbit.css`
5. Voor JavaScript:
   - Ga naar **Weergave** → **Thema-bestandseditor** (Theme File Editor)
   - OF gebruik een plugin zoals "Simple Custom CSS and JS"
   - OF voeg toe via **Aanpassen** → **Aangepaste code** als je thema dit ondersteunt
   - Plak de volledige inhoud van `label-orbit.js` in een custom JavaScript sectie

### Stap 2: HTML Blok Toevoegen

1. Maak een nieuwe pagina aan of bewerk een bestaande
2. Klik op **+** om een nieuw blok toe te voegen
3. Zoek naar **"Aangepaste HTML"** of **"Custom HTML"** blok
4. Plak de volgende HTML structuur:

```html
<div class="label-orbit">
  <div class="orbit-label">Label 1</div>
  <div class="orbit-label">Label 2</div>
  <div class="orbit-label">Label 3</div>
  <!-- Voeg zoveel labels toe als je wilt -->
</div>
```

### Stap 3: Meerdere Orbits (Optioneel)

Je kunt meerdere orbit-secties toevoegen op dezelfde pagina. Voeg gewoon een nieuw Custom HTML blok toe met dezelfde structuur:

```html
<div class="label-orbit">
  <div class="orbit-label">Principle 1</div>
  <div class="orbit-label">Principle 2</div>
  <!-- etc. -->
</div>

<!-- Optionele spacing tussen orbits -->
<div style="margin: 80px 0;"></div>

<div class="label-orbit">
  <div class="orbit-label">Method 1</div>
  <div class="orbit-label">Method 2</div>
  <!-- etc. -->
</div>
```

### Technische Details

**Positionering Algoritme:**
- Meet eerst alle label afmetingen
- Bereken ellips radius op basis van schermgrootte en oriëntatie
- Plaats 1 label bovenaan (angle = -π/2) en 1 onderaan (angle = π/2)
- Verdeel overige labels over linker- en rechterkant
- Bereken dynamische gaps: `gap = (beschikbare ruimte - totale label hoogte) / (aantal labels + 1)`
- Converteer Y-posities naar hoeken op de ellips

**Ellips Dimensies:**
- Landscape: `width/3.0` × `height/2.2`
- Mobile portrait: `width/3.5` × `height/2.5`
- Desktop: `width/3.2` × `height/2.4`

**Container Hoogte (Landscape):**
- Basis: 380px voor 8 labels
- Extra: +35px per label boven de 8
- Voorbeeld: 11 labels = 380px + (3 × 35px) = 485px

## Features

✅ Geen overlappende labels  
✅ Automatische herpositionering bij resize/rotatie  
✅ WordPress compatibel (werkt met late-loading content)  
✅ Safari en iPhone optimalisaties  
✅ Debug mode beschikbaar (commented out in code)  
✅ Performance geoptimaliseerd met IIFE pattern  

## Browser Support

- Chrome/Edge (modern)
- Firefox (modern)
- Safari (desktop + iOS)
- Mobiele browsers (getest op iPhone)

## Licentie

Ontwikkeld voor FamilieFocus website.
