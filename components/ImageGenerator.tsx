
import React, { useState, useEffect, useRef } from 'react';
import { generateImage, enhancePrompt } from '../services/geminiService';
import { AspectRatio } from '../types';
import { IMAGE_ASPECT_RATIOS, IMAGE_STYLES, IMAGE_STYLE_PREVIEWS } from '../constants';
import { LoadingSpinner } from './LoadingSpinner';
import { Image, Wand2, Download } from 'lucide-react';

export const ImageGenerator: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [style, setStyle] = useState(IMAGE_STYLES[0]);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('1:1');
  const [isLoading, setIsLoading] = useState(false);
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [watermarkedImage, setWatermarkedImage] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!generatedImage) return;

    const img = new window.Image();
    img.src = `data:image/png;base64,${generatedImage}`;
    img.onload = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      
      canvas.width = img.width;
      canvas.height = img.height;
      
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.drawImage(img, 0, 0);

      const fontSize = Math.max(14, Math.min(img.width * 0.03, img.height * 0.03));
      ctx.font = `bold ${fontSize}px Arial`;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText('Srisanth AI', canvas.width - 10, canvas.height - 10);

      setWatermarkedImage(canvas.toDataURL('image/png'));
    };
  }, [generatedImage]);

  const handleEnhancePrompt = async () => {
    if (!prompt.trim() || isEnhancing) return;
    setIsEnhancing(true);
    try {
        const enhanced = await enhancePrompt(prompt);
        setPrompt(enhanced);
    } catch (err) {
        console.error("Failed to enhance prompt", err);
    } finally {
        setIsEnhancing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;

    setIsLoading(true);
    setError(null);
    setGeneratedImage(null);
    setWatermarkedImage(null);

    try {
      let finalPrompt = `${style} style, ${prompt}`;
      if (style === 'Thumbnail') {
        finalPrompt = `Vibrant, high-contrast, clickable YouTube thumbnail style, attention grabbing, trending on social media, professional, clean design, ${prompt}`;
      }
      const imageBytes = await generateImage(finalPrompt, aspectRatio);
      setGeneratedImage(imageBytes);
    } catch (err) {
      setError('Failed to generate image. Please try again.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-start h-full p-2 sm:p-4 overflow-y-auto">
      <canvas ref={canvasRef} className="hidden" />
      <div className="w-full max-w-3xl bg-[#1e1f20] p-6 rounded-2xl shadow-lg">
        <div className="text-center mb-6">
            <h2 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500">Generate an Image</h2>
            <p className="text-sm text-zinc-400">Bring your creative ideas to life with AI.</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="relative">
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="A futuristic spiderman in a neon-lit city, high detail..."
              className="w-full p-4 pr-12 bg-zinc-800/50 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all resize-none"
              rows={3}
              disabled={isLoading || isEnhancing}
            />
            <button
                type="button"
                onClick={handleEnhancePrompt}
                disabled={!prompt.trim() || isEnhancing || isLoading}
                className="absolute top-3 right-3 p-2 text-zinc-400 hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                title="Enhance Prompt"
            >
                {isEnhancing ? <LoadingSpinner className="w-5 h-5" /> : <Wand2 size={20} />}
            </button>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-2">Style</label>
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7 gap-3">
              {IMAGE_STYLES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStyle(s)}
                  className={`relative group aspect-square rounded-lg overflow-hidden transition-all duration-200 ease-in-out transform hover:scale-105 focus:outline-none
                    ${ style === s ? 'ring-2 ring-blue-500 shadow-lg shadow-blue-500/20' : 'ring-1 ring-zinc-700 hover:ring-zinc-500' }`}
                >
                  <img src={IMAGE_STYLE_PREVIEWS[s]} alt={s} className="w-full h-full object-cover"/>
                  <div className={`absolute inset-0 bg-black/60 group-hover:bg-black/40 transition-all ${style === s ? 'bg-black/30' : ''}`}></div>
                  <span className="absolute bottom-1 left-0 right-0 text-center text-xs font-semibold text-white p-1 bg-black/40">{s}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-2">Aspect Ratio</label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {IMAGE_ASPECT_RATIOS.map((ratio) => (
                <button
                  key={ratio.value}
                  type="button"
                  onClick={() => setAspectRatio(ratio.value)}
                  className={`py-2 px-3 rounded-md text-sm transition-all duration-200 ease-in-out transform hover:scale-105 ${
                    aspectRatio === ratio.value
                      ? 'bg-blue-600 text-white font-semibold shadow-md shadow-blue-600/20'
                      : 'bg-zinc-800/50 hover:bg-zinc-700'
                  }`}
                >
                  {ratio.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading || !prompt.trim()}
            className="w-full flex items-center justify-center py-3 px-4 bg-zinc-700 text-white font-bold rounded-lg hover:bg-zinc-600 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? <LoadingSpinner /> : <> Generate</>}
          </button>
        </form>

        {error && <p className="mt-4 text-center text-red-400">{error}</p>}
        
        <div className="mt-6 w-full flex items-center justify-center">
            {isLoading ? (
                <div className="w-full aspect-square bg-zinc-800/30 rounded-lg flex flex-col items-center justify-center text-zinc-400 border-2 border-dashed border-zinc-700">
                    <LoadingSpinner className="w-12 h-12" />
                    <p className="mt-4">Generating your vision...</p>
                </div>
            ) : watermarkedImage ? (
                <div className="relative group">
                    <img src={watermarkedImage} alt="Generated" className="rounded-lg shadow-lg shadow-black/30 max-w-full max-h-[512px]" />
                    <a
                        href={watermarkedImage}
                        download="srisanth-ai-image.png"
                        className="absolute bottom-4 right-4 bg-black/50 text-white p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 cursor-pointer"
                        title="Download Image"
                    >
                        <Download size={20} />
                    </a>
                </div>
            ) : (
                <div className="w-full aspect-square bg-zinc-800/30 rounded-lg flex flex-col items-center justify-center text-zinc-400 border-2 border-dashed border-zinc-700">
                    <Image size={48} />
                    <p className="mt-2">Your generated image will appear here</p>
                </div>
            )}
        </div>
      </div>
    </div>
  );
};
