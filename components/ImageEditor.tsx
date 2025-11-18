import React, { useState, useRef } from 'react';
import { editImage } from '../services/geminiService';
import { LoadingSpinner } from './LoadingSpinner';
import { Upload, Sparkles, X } from 'lucide-react';

export const ImageEditor: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [originalImage, setOriginalImage] = useState<{ file: File; preview: string } | null>(null);
  const [editedImage, setEditedImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setOriginalImage({ file, preview: URL.createObjectURL(file) });
      setEditedImage(null);
    }
  };

  const fileToGenerativePart = async (file: File) => {
    const base64EncodedDataPromise = new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
      reader.readAsDataURL(file);
    });
    return {
      base64: await base64EncodedDataPromise,
      mimeType: file.type,
    };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || !originalImage) return;

    setIsLoading(true);
    setError(null);

    try {
      const { base64, mimeType } = await fileToGenerativePart(originalImage.file);
      const resultBase64 = await editImage(prompt, base64, mimeType);
      setEditedImage(`data:image/png;base64,${resultBase64}`);
    } catch (err) {
      setError('Failed to edit image. Please try again.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };
  
  const clearImage = () => {
    setOriginalImage(null);
    setEditedImage(null);
    if(fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="flex flex-col items-center h-full p-4">
      {!originalImage ? (
        <div
          className="w-full max-w-md h-64 border-2 border-dashed border-zinc-700 rounded-lg flex flex-col items-center justify-center text-zinc-400 cursor-pointer hover:bg-zinc-800/50 transition-colors"
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload size={48} />
          <p className="mt-2">Click to upload an image</p>
          <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*" />
        </div>
      ) : (
        <div className="w-full max-w-4xl space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="relative">
                <p className="text-center text-sm mb-2 text-zinc-400">Original</p>
                <img src={originalImage.preview} alt="Original" className="w-full rounded-lg" />
                 <button onClick={clearImage} className="absolute top-0 right-0 m-2 bg-black/50 text-white rounded-full p-1.5 hover:bg-black/80 transition-colors">
                    <X size={16} />
                </button>
            </div>
            <div className="relative">
                <p className="text-center text-sm mb-2 text-zinc-400">Edited</p>
                {isLoading ? (
                    <div className="w-full aspect-square bg-[#1e1f20]/50 rounded-lg flex flex-col items-center justify-center"><LoadingSpinner className="w-10 h-10" /></div>
                ) : editedImage ? (
                    <img src={editedImage} alt="Edited" className="w-full rounded-lg" />
                ) : (
                    <div className="w-full aspect-square bg-[#1e1f20]/50 rounded-lg flex items-center justify-center text-zinc-400">Your edited image will appear here</div>
                )}
            </div>
          </div>
          <form onSubmit={handleSubmit} className="space-y-3">
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g., Change the background to a rainy city"
              className="w-full p-3 bg-[#1e1f20] rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={isLoading || !prompt.trim() || !originalImage}
              className="w-full flex items-center justify-center py-3 px-4 bg-zinc-700 text-white font-bold rounded-lg hover:bg-zinc-600 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? <LoadingSpinner /> : <><Sparkles className="mr-2" size={20} /> Edit Image</>}
            </button>
            {error && <p className="text-center text-red-400">{error}</p>}
          </form>
        </div>
      )}
    </div>
  );
};