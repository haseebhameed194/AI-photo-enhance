import React, { useState, useCallback, useRef } from 'react';
import { enhanceImageWithGemini } from './services/geminiService';
import { fileToBase64, getMimeType } from './utils/fileUtils';
import { DownloadIcon, ImageIcon, SparklesIcon, UploadIcon } from './components/icons';
import ImageComparator from './components/ImageComparator';

const App: React.FC = () => {
  const [originalImage, setOriginalImage] = useState<File | null>(null);
  const [originalImageUrl, setOriginalImageUrl] = useState<string | null>(null);
  const [enhancedImageUrl, setEnhancedImageUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        setError('Please select a valid image file.');
        return;
      }
      setOriginalImage(file);
      setOriginalImageUrl(URL.createObjectURL(file));
      setEnhancedImageUrl(null);
      setError(null);
    }
  };

  const handleEnhanceClick = useCallback(async () => {
    if (!originalImage) return;

    setIsLoading(true);
    setError(null);
    setEnhancedImageUrl(null);

    try {
      const base64Data = await fileToBase64(originalImage);
      const mimeType = getMimeType(originalImage.type);
      if (!mimeType) {
        throw new Error('Unsupported image type.');
      }
      
      const enhancedBase64 = await enhanceImageWithGemini(base64Data, mimeType);
      setEnhancedImageUrl(`data:image/png;base64,${enhancedBase64}`);

    } catch (err) {
      console.error(err);
      setError('Failed to enhance image. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [originalImage]);

  const triggerFileSelect = () => fileInputRef.current?.click();

  const ImagePlaceholder: React.FC<{ title: string }> = ({ title }) => (
    <div className="w-full h-64 md:h-96 bg-gray-800/50 rounded-lg border-2 border-dashed border-gray-600 flex flex-col items-center justify-center text-gray-500">
      <ImageIcon className="w-16 h-16 mb-4" />
      <span className="text-lg font-medium">{title}</span>
    </div>
  );
  
  const LoadingSpinner: React.FC = () => (
    <div className="absolute inset-0 bg-gray-900/70 flex flex-col items-center justify-center z-10 rounded-lg">
      <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      <p className="mt-4 text-white text-lg">Enhancing your image...</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-900 text-gray-200 font-sans">
      <main className="container mx-auto p-4 md:p-8">
        <header className="text-center mb-8 md:mb-12">
          <div className="inline-flex items-center gap-3">
            <SparklesIcon className="w-10 h-10 text-blue-400" />
            <h1 className="text-4xl md:text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-500">
              Gemini Image Enhancer
            </h1>
          </div>
          <p className="mt-4 text-lg text-gray-400 max-w-2xl mx-auto">
            Upload your photo, and let AI work its magic to enhance its quality, clarity, and vibrancy.
          </p>
        </header>

        {error && (
          <div className="bg-red-900/50 border border-red-700 text-red-300 px-4 py-3 rounded-lg relative mb-6 text-center" role="alert">
            <span className="block sm:inline">{error}</span>
          </div>
        )}

        {enhancedImageUrl && originalImageUrl ? (
          <div className="mb-8">
            <div className="flex flex-col items-center">
              <h2 className="text-2xl font-semibold mb-2 text-gray-300">Compare Result</h2>
              <p className="text-gray-400 mb-4 max-w-lg text-center">Slide the handle to see the difference between the original and AI-enhanced image.</p>
              <ImageComparator originalUrl={originalImageUrl} enhancedUrl={enhancedImageUrl} />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
            <div className="flex flex-col items-center">
              <h2 className="text-2xl font-semibold mb-4 text-gray-300">Original</h2>
              {originalImageUrl ? (
                <img src={originalImageUrl} alt="Original" className="w-full h-auto object-contain rounded-lg shadow-lg max-h-[60vh]"/>
              ) : (
                <ImagePlaceholder title="Upload an Image" />
              )}
            </div>
            <div className="flex flex-col items-center">
              <h2 className="text-2xl font-semibold mb-4 text-gray-300">Enhanced</h2>
              <div className="relative w-full">
                {isLoading && <LoadingSpinner />}
                <ImagePlaceholder title="AI Enhanced Version" />
              </div>
            </div>
          </div>
        )}


        <div className="bg-gray-800/50 rounded-lg p-6 flex flex-col md:flex-row items-center justify-center gap-4 sticky bottom-4 shadow-2xl backdrop-blur-sm border border-gray-700">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="image/png, image/jpeg, image/webp"
            className="hidden"
          />
          <button
            onClick={triggerFileSelect}
            className="w-full md:w-auto flex items-center justify-center gap-2 bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 px-6 rounded-lg transition-colors duration-300"
          >
            <UploadIcon className="w-5 h-5" />
            {originalImage ? 'Change Image' : 'Select Image'}
          </button>
          
          <button
            onClick={handleEnhanceClick}
            disabled={!originalImage || isLoading}
            className="w-full md:w-auto flex items-center justify-center gap-2 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-bold py-3 px-8 rounded-lg transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105 disabled:scale-100"
          >
            <SparklesIcon className="w-5 h-5" />
            {isLoading ? 'Enhancing...' : 'Enhance Image'}
          </button>

          {enhancedImageUrl && (
            <a
              href={enhancedImageUrl}
              download="enhanced-image.png"
              className="w-full md:w-auto flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-6 rounded-lg transition-colors duration-300"
            >
              <DownloadIcon className="w-5 h-5" />
              Download
            </a>
          )}
        </div>
      </main>
    </div>
  );
};

export default App;