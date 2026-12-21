// The 3D viewer's engine for /adventure. The page loads this file only when a reader opens the adventure, so the home page and
// the case studies do not pay for three.js. It only registers the engine: the app has already started the viewers on the page, and a viewer loads the engine when a reader presses Explore.
import { registerViewer3d } from 'toonish-ui';
import { threeEngine } from 'toonish-ui/viewer3d-three';

registerViewer3d(() => Promise.resolve(threeEngine));
