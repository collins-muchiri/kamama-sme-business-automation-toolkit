export const presets={
  hardware:{label:"Hardware",field:"Delivery site",template:"Material supply quotation",item:"Roofing sheet",price:"1250",sku:"HW-01",tracked:true,qty:"10"},
  "real-estate":{label:"Real estate",field:"Property code / viewing date",template:"Property service proposal",item:"Advisory service",price:"4000",sku:"RE-01",tracked:false,qty:"1"},
  education:{label:"Schools",field:"Programme / term",template:"Programme service proposal",item:"Programme",price:"8000",sku:"SC-01",tracked:false,qty:"1"},
  distribution:{label:"Distribution",field:"Route / depot",template:"Wholesale quotation",item:"Supply carton",price:"900",sku:"DI-01",tracked:true,qty:"20"},
  services:{label:"Professional services",field:"Milestone / scope",template:"Service proposal",item:"Reporting setup",price:"15000",sku:"SV-01",tracked:false,qty:"1"},
  retail:{label:"Retail",field:"Pickup / delivery",template:"Product quotation",item:"Household goods pack",price:"600",sku:"RT-01",tracked:true,qty:"5"}
} as const;
export type Industry=keyof typeof presets;
export function getPreset(value:string){if(!Object.hasOwn(presets,value)) throw Error("Unknown industry preset");return presets[value as Industry]}
