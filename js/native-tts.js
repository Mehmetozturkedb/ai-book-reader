import { Capacitor, registerPlugin } from "../vendor/capacitor-core/index.js";\n\nwindow.Capacitor = Capacitor;

window.NativeTts = registerPlugin("NativeTts");
