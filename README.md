# still here

**Wei-Tian Chen**  
Goldsmiths, University of London  
MA Computational Arts  
Workshops in Creative Coding – Final Project  
2026

## Project Description

*still here* is a single-screen interactive work that explores how variable reward structures can capture attention and reshape the feeling of agency.

The work invites viewers to repeatedly click through a sequence of incomplete photographic fragments, empty outcomes, rare visual rewards, and interruptive text. Rather than offering a fixed narrative, it uses a non-linear interaction loop in which repetition, uncertainty, and delayed reward gradually become the experience itself.

The project is informed by my own observation of compulsive scrolling and prolonged screen use, especially the addictive anticipation of what might appear next while using social media.

All photographic images used in this work were taken by me.

## Concept

This project explores how algorithmic reward structures can shape perception and sustain compulsive engagement.

The interaction is intentionally simple: the viewer clicks to continue. However, the system does not consistently reward that action. Sometimes it reveals fragmented images, sometimes rare states, and sometimes nothing at all. As the interaction continues, the work gradually shifts from attraction to interruption, prompting the viewer to reflect on their own repeated participation.

The work is designed as a non-linear interactive narrative for an untrained audience in a gallery-like viewing context.

## Technical Overview

This project was developed in **p5.js** as a real-time browser-based interactive system.

Key technical elements include:

- click-based interaction
- variable reward pacing
- common / rare / ultra-rare image states
- empty outcomes and black-screen interruptions
- sequential text interruptions
- partial image reveal through cropped photographic fragments
- external content organisation using `data.json`
- total click counter as a behavioural feedback device

The work uses a single-screen presentation format and is intended to be experienced through direct viewer interaction.

## Files

- `index.html` – project entry point
- `sketch.js` – main interaction logic
- `style.css` – page styling
- `data.json` – image metadata and text structure
- `img01.JPG` to `img22.JPG` – photographic image assets

## How to Run

### Option 1: Run locally
Open the project folder with a local server (recommended), for example:

- VS Code + Live Server

Then open `index.html` in the browser.

### Option 2: p5.js Web Editor
The project can also be opened as a p5.js sketch, as long as all asset files remain in the same directory structure.

## Controls

- **Mouse click** → continue interaction / trigger next state
- **F** → toggle fullscreen

## Presentation Context

This work is designed for a single-screen display, with viewers seated or positioned close enough to become absorbed in repeated clicking over a short duration.

The total click counter remains visible as a subtle reminder that interaction itself is accumulating, making the viewer aware of their own behavioural investment.

## Documentation

Video documentation:  
https://vimeo.com/1185018597?share=copy&fl=sv&fe=ci

## Notes

This project was developed as part of the final project for **Workshops in Creative Coding**.

The work focuses on using relatively simple computational means to build a conceptually-driven interaction system, rather than prioritising visual complexity alone.

## Credits

All code and photographic materials by **Wei-Tian Chen**, unless otherwise noted.

## Technical References

This project draws on techniques developed through module workshops, personal experimentation, and iterative testing in p5.js.

Conceptual and research references are included in the project documentation PDF.