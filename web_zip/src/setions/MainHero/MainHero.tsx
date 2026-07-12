import React from 'react';
import { Button } from '../../components/ui/button';
import { CMSContent } from '../../types';

interface MainHeroProps extends CMSContent {
  leftBackgroundColor?: string;
  rightBackgroundImage?: string;
}

export const MainHero: React.FC<MainHeroProps> = ({
  title = "COME SANO, AHORRA TIEMPO Y ALCANZA TUS METAS SIN COCINAR",
  description = "Sabemos que estás cansado de cocinar y repetir siempre lo mismo. Con Hola Dieta comes delicioso, cuidas tu salud y te olvidas del estrés de planear.",
  buttonText = "SELECCIONA TU PLAN",
  leftBackgroundColor = "bg-[#ffcfe3]",
  rightBackgroundImage = "bg-[url(/rectangle-1.png)]"
}) => {
  return (
    <section className="w-full relative">
      {/* Desktop Background Layers - Full Width */}
      <div className={`hidden md:block absolute inset-0 w-1/2 ${leftBackgroundColor} rounded-[45px_0px_0px_45px]`} />
      <div className="hidden md:block absolute inset-0 left-1/2 w-1/2 bg-cover bg-center rounded-[0px_45px_45px_0px]" 
           style={{ backgroundImage: 'url(/rectangle-1.png)' }} />

      {/* Content Container - 1440px max width */}
      <div className="relative z-10 max-w-[1440px] mx-auto flex flex-col md:flex-row md:h-[712px]">
        {/* Left Content Section */}
        <div className={`w-full md:w-1/2 flex flex-col justify-center px-16 md:px-12 lg:px-20 py-6 md:py-0 ${leftBackgroundColor} md:bg-transparent rounded-t-[45px] md:rounded-none`}>
          <div className="max-w-lg mx-auto md:mx-0 text-center md:text-left">
            <h1 className="[font-family:'Antonio',Helvetica] font-bold text-[#1e1e1e] text-2xl sm:text-3xl md:text-4xl lg:text-5xl tracking-[-0.25px] leading-tight mb-4 md:mb-8">
              {title}
            </h1>

            <p className="[font-family:'Inria_Serif',Helvetica] font-normal text-[#1e1e1e] text-base sm:text-lg md:text-lg lg:text-xl leading-6 sm:leading-7 md:leading-7 tracking-[-0.25px] mb-4 md:mb-12">
              {description}
            </p>

            <Button className="h-auto bg-[#e9ff93] rounded-[100px] border border-solid border-black text-black text-base sm:text-lg md:text-lg lg:text-xl [font-family:'Chivo',Helvetica] font-normal px-6 sm:px-8 md:px-[30px] py-3 sm:py-4 md:py-[15px] hover:bg-[#e9ff93]/80 mb-4 md:mb-0">
              {buttonText}
            </Button>
          </div>
        </div>

        {/* Right Image Section */}
        <div className="w-full md:w-1/2 h-80 md:h-[712px] bg-[url(/rectangle-1.png)] bg-cover bg-center md:bg-none rounded-b-[45px] md:rounded-none" />
      </div>
    </section>
  );
};