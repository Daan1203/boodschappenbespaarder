# BoodschappenBespaarder

Gratis webapp voor het vergelijken van beschikbare aanbiedingen van Albert Heijn, Lidl en Dirk, met folderoverzicht voor Albert Heijn, Lidl, Dirk en Kruidvat.

## Lokaal starten
1. Installeer Node.js 18 of nieuwer.
2. Open een terminal in deze map.
3. Voer `npm start` uit.
4. Open `http://localhost:3000`.

## Online publiceren met Render
Deze repository bevat `render.yaml` voor Render Blueprint-deployment.
1. Meld je aan bij Render en kies **New > Blueprint**.
2. Koppel de GitHub-repository en laat Render `render.yaml` gebruiken.
3. Na deployment geeft Render een publieke `onrender.com`-URL.

## Gratis gegevensbronnen
- PrijsProfeet gratis API: actuele promoties/aanbiedingen.
- Eerste.nl Folder API: foldermetadata met geldigheidsdatums.

## Beperkingen
- PrijsProfeet gratis geeft aanbiedingen, geen volledig regulier schapassortiment.
- De gratis API heeft geen cross-retailer EAN-match.
- Kruidvat heeft via Eerste.nl een folderoverzicht, geen productregels/prijzen in de open folderfeed.
- Etos ontbreekt in de openbare feeds.
- Winkelprijzen kunnen afwijken van de lokale Apeldoornse winkel.
