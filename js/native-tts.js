import { Capacitor, registerPlugin } from "../vendor/capacitor-core/index.js";

window.Capacitor = Capacitor;

window.NativeTts = registerPlugin("NativeTts");
