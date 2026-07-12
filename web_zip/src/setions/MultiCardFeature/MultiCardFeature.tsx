import React from 'react';
import { Button } from '../../components/ui/button';
import { Card, CardContent } from '../../components/ui/card';
import { PlanCard } from '../../types';

interface MultiCardFeatureProps {
  title?: string;
  subtitle?: string;
  cards?: PlanCard[];
  backgroundColor?: string;
}

export const MultiCardFeature: React.FC<MultiCardFeatureProps> = ({
  title = "PLANES",
  subtitle = "Cada plan se adapta a una necesidad",
  backgroundColor = "bg-white",
  cards = [
    {
      id: "balance",
      title: "BALANCE",
      description: "Sabemos que estás cansado de cocinar y repetir siempre lo mismo. Con Hola Dieta comes delicioso, cuidas tu salud y te olvidas del estrés de planear.",
      backgroundColor: "bg-[#e1fe6b]",
      buttonText: "ORDENA",
      imageUrl: "/rectangle-9.svg"
    },
    {
      id: "fitness",
      title: "FITNESS",
      description: "Sabemos que estás cansado de cocinar y repetir siempre lo mismo. Con Hola Dieta comes delicioso, cuidas tu salud y te olvidas del estrés de planear.",
      backgroundColor: "bg-[#ffcfe3]",
      buttonText: "ORDENA",
      imageUrl: "/rectangle-9.svg"
    },
    {
      id: "lowcarb",
      title: "LOW CARB",
      description: "Sabemos que estás cansado de cocinar y repetir siempre lo mismo. Con Hola Dieta comes delicioso, cuidas tu salud y te olvidas del estrés de planear.",
      backgroundColor: "bg-[#bfd730]",
      buttonText: "ORDENA",
      imageUrl: "/rectangle-9.svg"
    }
  ]
}) => {
  return (
    <section className={`w-full py-8 md:py-16 px-8 ${backgroundColor} rounded-[45px]`}>
      {/* Header */}
      <div className="text-center mb-8 md:mb-16">
        <h2 className="[font-family:'Antonio',Helvetica] font-bold text-black text-4xl lg:text-5xl text-center tracking-[-0.25px] leading-tight lg:leading-[120px] mb-2 lg:mb-4">
          {title}
        </h2>
        <p className="[font-family:'Chivo',Helvetica] font-medium text-[#1d1c21] text-xl text-center leading-7 tracking-[-0.25px]">
          {subtitle}
        </p>
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
        {cards.map((card, index) => (
          <Card
            key={card.id}
            className="w-full h-[571px] bg-[#d9d9d9] rounded-[45px] overflow-hidden relative"
          >
            <CardContent className="p-0 relative h-full">
              {/* Background Image */}
              <img
                className="absolute w-full h-full top-0 left-0 object-cover"
                alt="Plan background"
                src={card.imageUrl || "/rectangle-9.svg"}
              />

              {/* Content Background */}
              <div
                className={`absolute w-full h-[351px] bottom-0 left-0 ${card.backgroundColor} rounded-[0px_0px_45px_45px] flex flex-col justify-center items-center p-8`}
              >
                <h3 className="[font-family:'Chivo',Helvetica] font-bold text-black text-3xl lg:text-4xl text-center tracking-[-0.25px] leading-9 mb-6">
                  {card.title}
                </h3>

                <p className="[font-family:'Inria_Serif',Helvetica] font-normal text-[#1d1c21] text-base text-center leading-[22px] tracking-[-0.25px] mb-8 max-w-sm">
                  {card.description}
                </p>

                <Button className="h-auto bg-[#e9ff93] rounded-[100px] border border-solid border-black text-black text-xl lg:text-2xl [font-family:'Chivo',Helvetica] font-normal px-4 py-2.5 hover:bg-[#e9ff93]/80">
                  {card.buttonText}
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
};