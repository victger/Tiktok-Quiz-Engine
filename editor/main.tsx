import React from "react";
import { createRoot } from "react-dom/client";
import "../src/fonts";
import "./styles.css";
import { Editor } from "./Editor";

createRoot(document.getElementById("root")!).render(<Editor />);
