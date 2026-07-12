import React, { useState, useRef } from 'react';
import { Upload, X, Image, Loader2 } from 'lucide-react';

interface ImageUploadProps {
  currentImageUrl: string;
  onImageChange: (imageUrl: string) => void;
  disabled?: boolean;
  compact?: boolean;
}

const ImageUpload: React.FC<ImageUploadProps> = ({
  currentImageUrl,
  onImageChange,
  disabled = false,
  compact = false
}) => {
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('Por favor selecciona un archivo de imagen válido');
      return;
    }

    if (file.size > 5 * 1024 * 1024) { // 5MB limit
      alert('El archivo es demasiado grande. El tamaño máximo es 5MB');
      return;
    }

    try {
      setUploading(true);
      
      // Convert file to base64 data URL for immediate preview
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        onImageChange(result);
        setUploading(false);
      };
      reader.onerror = () => {
        alert('Error al leer el archivo de imagen');
        setUploading(false);
      };
      reader.readAsDataURL(file);
      
    } catch (error) {
      console.error('Error uploading image:', error);
      alert('Error al subir la imagen. Inténtalo de nuevo.');
      setUploading(false);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    
    const file = e.dataTransfer.files[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  };

  const handleRemoveImage = () => {
    onImageChange('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleBrowseClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="space-y-4">
      {/* Current Image Preview */}
      {currentImageUrl && (
        <div className="relative">
          <div className={`w-full bg-gray-100 rounded-xl overflow-hidden ${
            compact ? 'h-40' : 'h-48'
          }`}>
            <img
              src={currentImageUrl}
              alt="Recipe preview"
              className="w-full h-full object-cover"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.style.display = 'none';
              }}
            />
          </div>
          <button
            type="button"
            onClick={handleRemoveImage}
            disabled={disabled || uploading}
            className="absolute top-2 right-2 p-1 bg-red-500 hover:bg-red-600 text-white rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            title="Eliminar imagen"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Upload Area */}
      <div
        className={`border-2 border-dashed rounded-xl text-center transition-all ${
          compact ? 'p-6' : 'p-8'
        } ${
          dragOver
            ? 'border-primary-500 bg-primary-50'
            : 'border-gray-300 hover:border-gray-400'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={!disabled ? handleBrowseClick : undefined}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileInputChange}
          className="hidden"
          disabled={disabled || uploading}
        />

        {uploading ? (
          <div className="flex flex-col items-center">
            <Loader2 className={`text-primary-500 animate-spin mb-2 ${
              compact ? 'w-6 h-6' : 'w-8 h-8'
            }`} />
            <p className={`text-gray-600 ${compact ? 'text-xs' : 'text-sm'}`}>
              Subiendo imagen...
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center">
            <div className={`bg-gray-100 rounded-full ${
              compact ? 'p-2 mb-3' : 'p-3 mb-4'
            }`}>
              {currentImageUrl ? (
                <Image className={`text-gray-400 ${compact ? 'w-5 h-5' : 'w-6 h-6'}`} />
              ) : (
                <Upload className={`text-gray-400 ${compact ? 'w-5 h-5' : 'w-6 h-6'}`} />
              )}
            </div>
            <h3 className={`font-medium text-gray-900 mb-2 ${
              compact ? 'text-xs' : 'text-sm'
            }`}>
              {currentImageUrl ? 'Cambiar imagen' : 'Subir imagen de la receta'}
            </h3>
            <p className={`text-gray-500 mb-2 ${
              compact ? 'text-xs' : 'text-xs'
            }`}>
              Arrastra y suelta una imagen aquí, o haz clic para seleccionar
            </p>
            <p className={`text-gray-400 ${
              compact ? 'text-xs' : 'text-xs'
            }`}>
              PNG, JPG, GIF hasta 5MB
            </p>
          </div>
        )}
      </div>

      {/* Manual URL Input */}
      <div className="text-center">
        <p className={`text-gray-500 mb-2 ${compact ? 'text-xs' : 'text-xs'}`}>
          O ingresa una URL de imagen:
        </p>
        <input
          type="url"
          value={currentImageUrl.startsWith('data:') ? '' : currentImageUrl}
          onChange={(e) => onImageChange(e.target.value)}
          className={`w-full border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
            compact ? 'px-3 py-2 text-xs' : 'px-4 py-2 text-sm'
          }`}
          placeholder="https://ejemplo.com/imagen-receta.jpg"
          disabled={disabled || uploading}
        />
      </div>
    </div>
  );
};

export default ImageUpload;