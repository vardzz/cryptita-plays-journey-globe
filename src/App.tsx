import { BrowserRouter, Route, Routes } from "react-router-dom";
import { JourneyPage } from "./features/journey/components/JourneyPage";

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<JourneyPage />} />
        <Route path="/journey" element={<JourneyPage />} />
        <Route path="*" element={<JourneyPage />} />
      </Routes>
    </BrowserRouter>
  );
}
