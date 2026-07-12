import React, { useCallback, useState, useRef } from 'react';
import { Upload, FileText, X } from 'lucide-react';

interface FileUploadZoneProps {
  onFileLoaded: (content: string | ArrayBuffer, fileName: string) => void;
  acceptedExtensions?: string[];
  binaryExtensions?: string[];
  maxSizeMB?: number;
  label?: string;
  description?: string;
}

const FileUploadZone: React.FC<FileUploadZoneProps> = ({
  onFileLoaded,
  acceptedExtensions = ['.txt', '.csv'],
  binaryExtensions = ['.xls', '.xlsx', '.pdf'],
  maxSizeMB = 5,
  label = 'Subir archivo',
  description,
}) => {
  const [dragging, setDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const validateAndRead = useCallback((file: File) => {
    setError(null);

    const ext = '.' + file.name.split('.').pop()?.toLowerCase();
    if (!acceptedExtensions.includes(ext) && !acceptedExtensions.includes('*')) {
      setError(`Formato no valido. Aceptados: ${acceptedExtensions.join(', ')}`);
      return;
    }

    if (file.size > maxSizeMB * 1024 * 1024) {
      setError(`El archivo excede ${maxSizeMB}MB`);
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result;
      if (content) {
        setSelectedFile(file.name);
        onFileLoaded(content as string | ArrayBuffer, file.name);
      }
    };
    reader.onerror = () => setError('Error al leer el archivo');

    if (binaryExtensions.includes(ext)) {
      reader.readAsArrayBuffer(file);
    } else {
      reader.readAsText(file);
    }
  }, [acceptedExtensions, binaryExtensions, maxSizeMB, onFileLoaded]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) validateAndRead(file);
  }, [validateAndRead]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) validateAndRead(file);
  };

  const clearFile = () => {
    setSelectedFile(null);
    setError(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className="space-y-2">
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${
          dragging
            ? 'border-cyan-400 bg-cyan-50'
            : selectedFile
            ? 'border-green-300 bg-green-50'
            : 'border-gray-300 hover:border-gray-400 bg-gray-50 hover:bg-gray-100'
        }`}
      >
        {selectedFile ? (
          <div className="flex items-center justify-center space-x-2">
            <FileText className="w-5 h-5 text-green-600" />
            <span className="text-sm font-medium text-green-700">{selectedFile}</span>
            <button
              onClick={(e) => { e.stopPropagation(); clearFile(); }}
              className="p-0.5 text-gray-400 hover:text-red-500"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <>
            <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
            <p className="text-sm font-medium text-gray-700">{label}</p>
            {description && <p className="text-xs text-gray-500 mt-1">{description}</p>}
            <p className="text-xs text-gray-400 mt-2">
              {acceptedExtensions.join(', ')} - Max {maxSizeMB}MB
            </p>
          </>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={acceptedExtensions.join(',')}
        onChange={handleChange}
        className="hidden"
      />

      {error && (
        <p className="text-xs text-red-600">{error}</p>
      )}
    </div>
  );
};

export default FileUploadZone;
