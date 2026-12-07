import { Toaster } from './components/ui/toaster';
import { AiModelsPage } from './features/ai-models/ai-models-page';

export function App() {
  return (
    <>
      <AiModelsPage />
      <Toaster />
    </>
  );
}
