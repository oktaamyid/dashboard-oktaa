"use client";

import { ChangeEvent, useRef, useState } from "react";
import Image from "next/image";
import { Button } from "@astryxdesign/core/Button";

interface ImageUploaderProps {
     label?: string;
     previewImage: string | null;
     onFileChange: (file: File) => void;
     onRemoveImage: () => void;
}

export default function ImageUploader({
     label = "Image",
     previewImage,
     onFileChange,
     onRemoveImage,
}: ImageUploaderProps) {

     const [isDragging, setIsDragging] = useState(false);
     const fileInputRef = useRef<HTMLInputElement>(null);

     const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
          const file = e.target.files?.[0];
          if (file) onFileChange(file);
     };

     const handleDragOver = (e: React.DragEvent) => {
          e.preventDefault();
          setIsDragging(true);
     };

     const handleDragLeave = (e: React.DragEvent) => {
          e.preventDefault();
          setIsDragging(false);
     };

     const handleDrop = (e: React.DragEvent) => {
          e.preventDefault();
          setIsDragging(false);
          const file = e.dataTransfer.files?.[0];
          if (file && file.type.startsWith("image/")) {
               onFileChange(file);
          }
     };

     return (
          <div className="form-control w-full">
               <label className="label pb-1">
                    <span className="label-text text-zinc-500 font-bold uppercase tracking-widest text-[10px]">{label}</span>
               </label>

               <div
                    className={`
                         relative flex gap-6 items-start p-4 border border-dashed transition-all duration-200
                         ${isDragging ? 'border-white bg-white/10' : 'border-transparent'}
                    `}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
               >
                    {/* Preview Square */}
                    <div className="relative group shrink-0 w-28 h-24 bg-zinc-900/60 border border-white/10 rounded-md flex items-center justify-center overflow-hidden">
                         {previewImage ? (
                              <>
                                   <Image
                                        src={previewImage}
                                        alt="Preview"
                                        fill
                                        className="object-contain p-1"
                                   />
                                   <button
                                        type="button"
                                        onClick={onRemoveImage}
                                        className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white font-bold transition-opacity"
                                   >
                                        REMOVE
                                   </button>
                              </>
                         ) : (
                              <span className="text-zinc-700 text-xs uppercase text-center p-2">
                                   {isDragging ? "Drop Here" : "No Image"}
                              </span>
                         )}
                    </div>

                    {/* Controls */}
                    <div className="flex flex-col items-start gap-2 w-full">
                         <input
                              type="file"
                              ref={fileInputRef}
                              onChange={handleFileChange}
                              accept="image/*"
                              className="hidden"
                         />
                         <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              label={previewImage ? "Change Image" : "Upload Image"}
                              onClick={() => fileInputRef.current?.click()}
                         />
                         <div className="text-[10px] text-zinc-500 uppercase tracking-wide">
                              {isDragging ? "Drop image to upload" : "Supports JPG/PNG. Max 5MB. Drag & Drop supported."}
                         </div>
                    </div>
               </div>
          </div>
     );
}