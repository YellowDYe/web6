import React from 'react';
import { Button } from '../../components/ui/button';
import { CMSContent } from '../../types';

interface FeatureFullImageProps extends CMSContent {
  leftImage?: string;
  rightBackgroundColor?: string;
}

export const FeatureFullImage: React.FC<FeatureFullImageProps> = ({
  title = "RECIBE TODOS TUS ALIMENTOS SIN SALIR DE CASA",
  description = "Sabemos que estás cansado de cocinar y repetir siempre lo mismo. Con Hola Dieta comes delicioso, cuidas tu salud y te olvidas del estrés de planear.",
  buttonText = "SELECCIONA TU PLAN",
  leftImage = "/clip-path-group.png",
  rightBackgroundColor = "bg-white"
}) => {
  return (
    <section className={`w-full ${rightBackgroundColor} rounded-[45px] py-8 md:py-16`}>
      <div className="w-full max-w-7xl mx-auto px-8">
        {/* Mobile: Image first, then content */}
        <div className="flex flex-col md:flex-row md:items-center gap-8">
          {/* Image - shows first on mobile, second on desktop */}
          <div className="w-full md:w-1/2 flex justify-center order-1 md:order-2">
            <img
              className="max-w-full h-auto"
              alt="Feature illustration"
              src={leftImage}
            />
          </div>

          {/* Content - shows second on mobile, first on desktop */}
          <div className="w-full md:w-1/2 order-2 md:order-1 text-center md:text-left">
            <h2 className="[font-family:'Antonio',Helvetica] font-bold text-black text-3xl md:text-4xl lg:text-5xl tracking-[-0.25px] leading-tight md:leading-[70px] mb-6 md:mb-8">
              {title}
            </h2>

            <p className="[font-family:'Inria_Serif',Helvetica] font-normal text-[#1d1c21] text-lg md:text-xl tracking-[-0.25px] leading-6 md:leading-7 mb-8 md:mb-12 max-w-lg mx-auto md:mx-0">
              {description}
            </p>

            <Button className="h-auto bg-[#e9ff93] rounded-[100px] border border-solid border-black text-black text-lg md:text-xl [font-family:'Chivo',Helvetica] font-normal px-6 md:px-[30px] py-3 md:py-[15px] hover:bg-[#e9ff93]/80">
              {buttonText}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}