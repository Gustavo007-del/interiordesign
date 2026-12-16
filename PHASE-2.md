# Phase 2 · Offices and commercial buildings

The primary audience is a company fitting out a workplace or a building owner commissioning shared interiors. The existing lounge is a concept study for a visitor waiting area.

Open the commercial walkthrough at a reception desk with a clear line of sight to the visitor lounge. Continue through a glazed boardroom to an open work floor with task seating, screened focus desks and acoustic ceiling panels. Return to the building lobby to show wayfinding, the lift bank and the relationship between common areas and tenant space.

Build the office in Blender at metre scale. Keep the lobby, boardroom and work floor in separate streaming packages. Instance repeated desks, chairs and light fittings. Reuse the walnut, stone and brass finishes. Review the wide and detail renders, compressed sizes and architectural AO before integrating the camera path.

Organize the portfolio by workplace fit-outs, reception areas and commercial common spaces. Show floor area, team capacity, scope and outcomes where the studio can substantiate them. Label concept renders separately from completed commissions.

Use “Discuss your workplace” for enquiries. Collect location, building type, approximate area, team size, budget range and target opening date alongside contact details.

## Step 4 implementation

The homepage opens on three workplace concept stills. The visitor lounge, material library, office walkthrough and assembly sequence use the persistent 3D renderer. The office is a single 4.13 MB Blender export shared by the walkthrough and cutaway. Using one floor preserves the continuous camera path and avoids an extra download for the process section. Its floor plate measures 17.4 × 8 m, with eight meeting chairs and six workstations.

The portfolio is illustrative. The journal uses studio observations while client permissions and actual project details are pending. No client quotes or studio performance claims are implied by the model figures.

The local enquiry handler writes to the ignored `.enquiries/` directory. The form asks for area, location, headcount and timing in the brief. Confirm the studio name, regional budget bands and a durable lead destination before deployment.

Run `npm run check:room` and `npm run check:site` against the local development server on port 3000 with Chrome installed. The site check submits an enquiry with a unique test address and removes its own record after verifying it.
