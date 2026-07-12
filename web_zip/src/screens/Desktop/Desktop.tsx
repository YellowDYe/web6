import React from "react";
import { Button } from "../../components/ui/button";
import { Card, CardContent } from "../../components/ui/card";

export const Desktop = (): JSX.Element => {
  const navigationItems = [
    { label: "Planes", active: true },
    { label: "Nosotros", active: false },
    { label: "FAQ", active: false },
    { label: "Contact", active: false },
    { label: "Link", active: false },
  ];

  const planCards = [
    {
      title: "BALANCE",
      description:
        "Sabemos que estás cansado de cocinar y repetir siempre lo mismo. Con Hola Dieta comes delicioso, cuidas tu salud y te olvidas del estrés de planear.",
      backgroundColor: "bg-[#e1fe6b]",
      backgroundImage: "bg-[url(/rectangle-8.svg)]",
    },
    {
      title: "FITNESS",
      description:
        "Sabemos que estás cansado de cocinar y repetir siempre lo mismo. Con Hola Dieta comes delicioso, cuidas tu salud y te olvidas del estrés de planear.",
      backgroundColor: "bg-[#ffcfe3]",
      backgroundImage: "bg-[url(/rectangle-9.svg)]",
    },
    {
      title: "LOW CARB",
      description:
        "Sabemos que estás cansado de cocinar y repetir siempre lo mismo. Con Hola Dieta comes delicioso, cuidas tu salud y te olvidas del estrés de planear.",
      backgroundColor: "bg-[#bfd730]",
      backgroundImage: "",
    },
  ];

  const steps = [
    {
      number: "1",
      title: "Paso 1",
      description:
        "Sabemos que estás cansado de cocinar y repetir siempre lo mismo. Con Hola Dieta comes delicioso, cuidas tu salud y te olvidas del estrés de planear.",
      left: "left-[157px]",
      circleLeft: "left-[284px]",
    },
    {
      number: "2",
      title: "Paso 2",
      description:
        "Sabemos que estás cansado de cocinar y repetir siempre lo mismo. Con Hola Dieta comes delicioso, cuidas tu salud y te olvidas del estrés de planear.",
      left: "left-[557px]",
      circleLeft: "left-[686px]",
    },
    {
      number: "3",
      title: "Pase 3",
      description:
        "Sabemos que estás cansado de cocinar y repetir siempre lo mismo. Con Hola Dieta comes delicioso, cuidas tu salud y te olvidas del estrés de planear.",
      left: "left-[953px]",
      circleLeft: "left-[1076px]",
    },
  ];

  return (
    <div className="bg-white grid justify-items-center [align-items:start] w-screen">
      <div className="bg-white overflow-hidden w-[1516px] h-[4978px] relative">
        <section className="absolute w-[1439px] h-[810px] top-[3315px] left-[38px] bg-white rounded-[45px] border border-solid border-black">
          <div className="w-[205px] h-[53px] top-[597px] left-48 flex items-center justify-center absolute">
            <Button className="h-auto bg-[#e9ff93] rounded-[100px] border border-solid border-black text-black text-xl [font-family:'Chivo',Helvetica] font-normal px-[30px] py-[15px] hover:bg-[#e9ff93]/80">
              SELECCIONA TU PLAN
            </Button>
          </div>

          <h2 className="absolute top-[180px] left-[157px] [font-family:'Antonio',Helvetica] font-bold text-black text-5xl tracking-[-0.25px] leading-[70px]">
            RECIBE TODOS <br />
            TUS ALIMENTOS <br />
            SIN SALIR DE CASA
          </h2>

          <p className="absolute w-[479px] top-[432px] left-[147px] [font-family:'Inria_Serif',Helvetica] font-normal text-[#1d1c21] text-xl tracking-[-0.25px] leading-7">
            Sabemos que estás cansado de cocinar y repetir siempre lo mismo. Con
            Hola Dieta comes delicioso, cuidas tu salud y te olvidas del estrés
            de planear.
          </p>

          <div className="absolute w-[520px] h-[517px] top-[153px] left-[794px]">
            <img
              className="absolute w-[518px] h-[516px] top-0 left-0"
              alt="Clip path group"
              src="/clip-path-group.png"
            />

            <img
              className="absolute w-[520px] h-[517px] top-0 left-0"
              alt="Clip path group"
            />
          </div>
        </section>

        <section className="absolute w-[1439px] h-[810px] top-[1669px] left-[38px] bg-[#f4ffeb] rounded-[45px] border border-solid border-black">
          <div className="absolute w-[934px] h-36 top-[52px] left-[235px]">
            <h2 className="absolute w-[619px] h-[117px] top-0 left-[174px] [font-family:'Antonio',Helvetica] font-bold text-black text-5xl text-center tracking-[-0.25px] leading-[120px] whitespace-nowrap">
              COMO FUNCIONA
            </h2>

            <p className="w-[934px] top-[102px] left-0 [font-family:'Chivo',Helvetica] font-medium text-[#1d1c21] text-xl text-center leading-7 absolute tracking-[-0.25px]">
              Sabemos que estás cansado de cocinar y repetir siempre lo mismo.
            </p>
          </div>

          {steps.map((step, index) => (
            <div key={index}>
              <h3
                className={`${step.left} absolute w-[313px] h-[82px] top-[361px] [font-family:'Chivo',Helvetica] font-bold text-black text-4xl text-center tracking-[-0.25px] leading-9`}
              >
                {step.title}
              </h3>

              <p
                className={`w-[331px] top-[465px] ${step.left} [font-family:'Inria_Serif',Helvetica] font-normal text-[#1d1c21] text-xl text-center leading-7 absolute tracking-[-0.25px]`}
              >
                {step.description}
              </p>

              <div
                className={`w-[79px] ${step.circleLeft} absolute h-[77px] top-[262px]`}
              >
                <div className="relative w-[77px] h-[77px] bg-[#bfd730] rounded-[38.5px]">
                  <div className="absolute w-[15px] top-[15px] left-[31px] [font-family:'Inria_Serif',Helvetica] font-normal text-black text-[40px] tracking-[-0.25px] leading-7 whitespace-nowrap">
                    {step.number}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </section>

        <section className="absolute w-[1439px] h-[810px] top-[846px] left-[38px] bg-white rounded-[45px] border border-solid border-black">
          {planCards.map((plan, index) => (
            <Card
              key={index}
              className={`absolute w-[375px] h-[571px] top-[180px] ${index === 0 ? "left-[131px]" : index === 1 ? "left-[533px]" : "left-[933px]"} bg-[#d9d9d9] rounded-[45px] ${plan.backgroundImage} bg-[100%_100%]`}
            >
              <CardContent className="p-0 relative h-full">
                <img
                  className="absolute w-[373px] h-[571px] top-0 left-0"
                  alt="Rectangle"
                  src="/rectangle-9.svg"
                />

                <div
                  className={`absolute w-[373px] h-[351px] top-[220px] ${index === 0 ? "left-0.5" : index === 1 ? "left-0" : "left-px"} ${plan.backgroundColor} rounded-[0px_0px_45px_45px]`}
                />

                <div className="flex w-[191px] h-[82px] items-center justify-center absolute top-[449px] left-[92px]">
                  <Button className="h-auto bg-[#e9ff93] rounded-[100px] border border-solid border-black text-black text-2xl [font-family:'Chivo',Helvetica] font-normal px-4 py-2.5 hover:bg-[#e9ff93]/80">
                    ORDENA
                  </Button>
                </div>

                <h3
                  className={`absolute w-[313px] h-[82px] top-56 ${index === 0 ? "left-[29px]" : index === 1 ? "left-[39px]" : "left-[30px]"} [font-family:'Chivo',Helvetica] font-bold text-black text-4xl text-center tracking-[-0.25px] leading-9`}
                >
                  {plan.title}
                </h3>

                <p
                  className={`w-[304px] top-[316px] ${index === 0 ? "left-[34px]" : index === 1 ? "left-[38px]" : "left-[39px]"} [font-family:'Inria_Serif',Helvetica] font-normal text-[#1d1c21] text-lg text-center leading-[22px] absolute tracking-[-0.25px]`}
                >
                  {plan.description}
                </p>
              </CardContent>
            </Card>
          ))}

          <div className="absolute w-[840px] h-[151px] top-0 left-[301px]">
            <div className="absolute w-[397px] h-[140px] top-0 left-56">
              <h2 className="absolute h-[120px] top-[9px] left-[136px] [font-family:'Antonio',Helvetica] font-bold text-black text-5xl text-center tracking-[-0.25px] leading-[120px] whitespace-nowrap">
                PLANES
              </h2>
            </div>

            <div className="absolute w-[840px] h-12 top-[103px] left-0">
              <p className="absolute top-[9px] left-[248px] [font-family:'Chivo',Helvetica] font-medium text-[#1d1c21] text-xl text-center tracking-[-0.25px] leading-7 whitespace-nowrap">
                Cada plan se adapta a una necesidad
              </p>
            </div>
          </div>

          <div className="absolute h-8 top-[468px] left-14 [font-family:'Chivo',Helvetica] font-normal text-black text-2xl tracking-[0] leading-8 whitespace-nowrap">
            {""}
          </div>
        </section>

        <section className="absolute w-[1439px] h-[810px] top-[4137px] left-[38px] bg-[#ffb3e3] rounded-[45px]">
          <img
            className="absolute w-[457px] h-[633px] top-[88px] left-[139px]"
            alt="Clip path group"
            src="/clip-path-group-1.png"
          />

          <h2 className="absolute w-[479px] h-[120px] top-[97px] left-[805px] [font-family:'Antonio',Helvetica] font-bold text-black text-5xl tracking-[-0.25px] leading-[67px]">
            CONTACTOS
          </h2>

          <div className="w-[479px] top-[257px] left-[805px] [font-family:'Inria_Serif',Helvetica] font-normal text-[#1d1c21] text-xl leading-7 absolute tracking-[-0.25px]">
            Sabemos que estás cansado de cocinar y repetir siempre lo mismo. Con
            Hola Dieta comes delicioso, cuidas tu salud y te olvidas del estrés
            de planear.
            <br />
            <br />
            Telefono:
            <br />
            52 1 5545559432
            <br />
            <br />
            Email:
            <br />
            yellowdye@dobf.com
          </div>

          <img
            className="absolute w-12 h-12 top-[134px] left-[736px]"
            alt="Phone call"
            src="/phone-call.svg"
          />
        </section>

        <header className="flex flex-wrap w-[1440px] h-[104px] items-center gap-[0px_24px] p-8 absolute top-0 left-[38px] bg-[#e9ff93] rounded-[0px_0px_45px_45px] overflow-hidden [border-top-style:none] [border-right-style:none] border-b [border-bottom-style:solid] [border-left-style:none] border-[#d9d9d9]">
          <div className="inline-flex items-center gap-6 relative flex-[0_0_auto]">
            <img
              className="relative w-10 mt-[-1.75px] mb-[-1.75px]"
              alt="Figma"
              src="/figma.svg"
            />
          </div>

          <nav className="flex flex-wrap items-start justify-end gap-[8px_8px] relative flex-1 grow">
            {navigationItems.map((item, index) => (
              <Button
                key={index}
                variant="ghost"
                className={`h-auto inline-flex items-center justify-center gap-2 p-2 relative flex-[0_0_auto] ${item.active ? "bg-[#ffb3e3] rounded-[100px]" : "rounded-lg"} [font-family:'Chivo',Helvetica] font-normal text-[#1e1e1e] text-base tracking-[0] leading-4 hover:bg-[#ffb3e3]/80`}
              >
                {item.label}
              </Button>
            ))}
          </nav>

          <div className="flex w-[178px] items-center gap-3 relative">
            <Button className="h-auto flex items-center justify-center gap-2 p-2 relative flex-1 grow bg-[#bfd730] rounded-[1000px] overflow-hidden border border-solid border-[#767676] [font-family:'Chivo',Helvetica] font-normal text-[#1e1e1e] text-base tracking-[0] leading-4 hover:bg-[#bfd730]/80">
              Sign in
            </Button>

            <Button className="h-auto flex items-center justify-center gap-2 p-2 relative flex-1 grow bg-[#2c2c2c] rounded-[1000px] overflow-hidden border border-solid [font-family:'Chivo',Helvetica] font-normal text-neutral-100 text-base tracking-[0] leading-4 hover:bg-[#2c2c2c]/80">
              Register
            </Button>
          </div>
        </header>

        <section className="absolute w-[719px] h-[712px] top-[122px] left-[38px] bg-[#ffcfe3] rounded-[45px_0px_0px_45px]">
          <h1 className="absolute top-[117px] left-[87px] [font-family:'Antonio',Helvetica] font-bold text-[#1e1e1e] text-5xl tracking-[-0.25px] leading-[58px]">
            COME SANO, <br />
            AHORRA TIEMPO <br />Y ALCANZA TUS METAS
            <br />
            SIN COCINAR
          </h1>

          <p className="w-[499px] top-[393px] left-[87px] [font-family:'Inria_Serif',Helvetica] font-normal text-[#1e1e1e] text-xl leading-7 absolute tracking-[-0.25px]">
            Sabemos que estás cansado de cocinar y repetir siempre lo mismo. Con
            Hola Dieta comes delicioso, cuidas tu salud y te olvidas del estrés
            de planear.
          </p>

          <div className="w-[205px] h-[53px] top-[553px] left-[122px] flex items-center justify-center absolute">
            <Button className="h-auto bg-[#e9ff93] rounded-[100px] border border-solid border-black text-black text-xl [font-family:'Chivo',Helvetica] font-normal px-[30px] py-[15px] hover:bg-[#e9ff93]/80">
              SELECCIONA TU PLAN
            </Button>
          </div>
        </section>

        <div className="absolute w-[720px] h-[712px] top-[122px] left-[757px] bg-[url(/rectangle-1.png)] bg-[100%_100%]" />

        <section className="absolute w-[1439px] h-[810px] top-[2493px] left-[38px]">
          <div className="absolute w-[720px] h-[810px] top-0 left-[719px] bg-[#e9ff93] rounded-[0px_45px_45px_0px]" />

          <h2 className="absolute w-[274px] h-[74px] top-[85px] left-[807px] [font-family:'Antonio',Helvetica] font-bold text-black text-5xl tracking-[-0.25px] leading-[70px] whitespace-nowrap">
            BENEFICIOS
          </h2>

          <div className="absolute w-[545px] top-[234px] left-[807px] [font-family:'Inria_Serif',Helvetica] font-normal text-transparent text-xl tracking-[-0.25px] leading-[35px]">
            <span className="font-bold text-[#1d1c21] tracking-[-0.05px]">
              Más tiempo para ti
              <br />
            </span>

            <span className="text-[#1d1c21] tracking-[-0.05px]">
              Olvídate de cocinar y lavar, la comida llega lista para calentar.
              <br />
              <br />
            </span>

            <span className="font-bold text-[#1d1c21] tracking-[-0.05px]">
              Comida rica y saludable
              <br />
            </span>

            <span className="text-[#1d1c21] tracking-[-0.05px]">
              Platillos variados que te ayudan a bajar de peso y mantener
              energía.
              <br />
              <br />
            </span>

            <span className="font-bold text-[#1d1c21] tracking-[-0.05px]">
              Flexibilidad total
              <br />
            </span>

            <span className="text-[#1d1c21] tracking-[-0.05px]">
              Pausa tu plan, ajusta por alergias o elige el menú que mejor se
              adapte a ti.
              <br />
            </span>
          </div>

          <img
            className="absolute w-[721px] h-[809px] top-px left-0"
            alt="Rectangle"
            src="/rectangle.png"
          />
        </section>

        <img
          className="absolute w-[760px] h-[1277px] top-[663px] left-[-4935px]"
          alt="D"
          src="/d86f243b1b.png"
        />
      </div>
    </div>
  );
};
