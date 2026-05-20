import React, { useState } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import HomePage from "@/pages/HomePage";
import ReaderPage from "@/pages/ReaderPage";
import LibraryPage from "@/pages/LibraryPage";

function App() {
  const [currentStory, setCurrentStory] = useState(null);
  const [savedId, setSavedId] = useState(null);

  const handleSetCurrent = (s) => {
    setCurrentStory(s);
    setSavedId(null);
  };

  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage setCurrentStory={handleSetCurrent} />} />
          <Route
            path="/read"
            element={
              <ReaderPage
                story={currentStory}
                savedId={savedId}
                onSaved={(id) => setSavedId(id)}
              />
            }
          />
          <Route
            path="/library"
            element={
              <LibraryPage
                setCurrentStory={setCurrentStory}
                setSavedId={setSavedId}
              />
            }
          />
        </Routes>
      </BrowserRouter>
      <Toaster
        theme="dark"
        position="bottom-right"
        toastOptions={{
          className:
            "!rounded-none !border-2 !border-[#374151] !bg-[#0d0d0d] !text-[#f3f4f6] !font-mono",
        }}
      />
    </div>
  );
}

export default App;
