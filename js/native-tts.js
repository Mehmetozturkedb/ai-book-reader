import { Capacitor, registerPlugin } from "../vendor/capacitor-core/dist/index.js";

window.Capacitor = Capacitor;

window.NativeTts = registerPlugin("NativeTts");
