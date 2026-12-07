// Built-in Local Guide entries. They show up for everyone, beside whatever the admin adds, and cannot be edited or deleted from the guide.
// Sources: festival names, towns and months agree across several published festival lists (Wikipedia "Camarines Norte" and "Daet",
// Jon to the World, Byahero). Where those sources disagree on exact dates, only the month is given.
// Phone numbers: the Provincial Government of Camarines Norte, "Emergency Hotlines" page (camsnorte.com), 2024.
// One number that the page lists for both Basud and Mercedes (0999-336-9991) is left out because it could not be confirmed for either.
window.TT_GUIDE_BUILTIN = [
  // ---- Festivals ----
  { kind: 'festival', town: 'Daet', title: 'Pinyasan (Pineapple) Festival', detail: 'Held in June. Celebrates the Formosa pineapple, the province’s main agricultural product, and the farmers who grow it.' },
  { kind: 'festival', town: 'Daet', title: 'Bantayog Festival', detail: 'Held around April, with the province’s founding anniversary. Remembers Daet’s part in the first Rizal monument.' },
  { kind: 'festival', town: 'Basud', title: 'Rahugan Festival', detail: 'Held in the second half of October (about October 18–24). Celebrates family, belonging and community spirit in Basud.' },
  { kind: 'festival', town: 'Mercedes', title: 'Kadagatan Festival', detail: 'Held August 1–8. A fishermen’s thanksgiving for the sea’s bounty and for the town’s fishing and fish farming.' },
  { kind: 'festival', town: 'Talisay', title: 'Paruyan Festival', detail: 'Starts around September 9 and runs into October. Celebrates rice, the town’s main product, and its culture.' },
  { kind: 'festival', town: 'Labo', title: 'Busig-on Festival', detail: 'Held in early September. Labo’s town festival, with competitions that show off the town’s talent, sites and history.' },
  { kind: 'festival', town: 'Paracale', title: 'Pabirik Festival', detail: 'Late January to early February, around the feast of Our Lady of Candelaria. Celebrates Paracale’s gold-mining history and gold-panning (pabirik) culture.' },
  { kind: 'festival', town: 'Jose Panganiban', title: 'Mambulawan Festival', detail: 'Late September to October 7, the feast of Our Lady of the Most Holy Rosary. Celebrates the town’s culture, mining history and community unity.' },
  { kind: 'festival', town: 'Capalonga', title: 'Palong Festival', detail: 'Mid-May, ending May 13 with the feast of the Black Nazarene. Includes street dancing and an agro-industrial fair.' },
  { kind: 'festival', town: 'Santa Elena', title: 'Palayog Festival', detail: 'Santa Elena’s town festival. Dates change from year to year, so check with the municipal office.' },
  { kind: 'festival', town: 'San Lorenzo Ruiz', title: 'Boyuboy Festival', detail: 'San Lorenzo Ruiz’s town festival. Dates change from year to year, so check with the municipal office.' },
  { kind: 'festival', town: 'San Vicente', title: 'Mananap Festival', detail: 'San Vicente’s town festival. Dates change from year to year, so check with the municipal office.' },
  { kind: 'festival', town: 'Vinzons', title: 'Babakasin Festival', detail: 'Vinzons’s town festival. Dates change from year to year, so check with the municipal office.' },

  // ---- Food and pasalubong ----
  { kind: 'food', town: 'Province-wide', title: 'Camarines Norte pineapple', detail: 'A small, sweet Formosa pineapple, the province’s signature crop. Best around the Pinyasan Festival in June.' },
  { kind: 'food', town: 'Daet', title: 'Pili nut treats', detail: 'Pili tarts, pili rolls, crispy pili and pili candies. Pili nuts are used in many local snacks, so they make easy pasalubong.' },
  { kind: 'food', town: 'Province-wide', title: 'Smoked fish (tinapa)', detail: 'A native delicacy, often made from blackfin scad and preserved by smoking. A popular pasalubong.' },
  { kind: 'food', town: 'Paracale', title: 'Gold jewelry', detail: 'Paracale’s gold-mining history lives on in its jewelry craft. Buy from a shop you trust and ask for a receipt.' },
  { kind: 'food', town: 'Paracale', title: 'Tinumok', detail: 'Grated coconut, shrimp, ginger, garlic and onion wrapped in gabi leaf and boiled in coconut milk, topped with thick coconut milk.' },
  { kind: 'food', town: 'Labo', title: 'Sinantol', detail: 'Grated santol cooked in coconut milk with chili, sometimes with meat. A Bicol dish you can find in Labo and Paracale.' },

  // ---- Emergency hotlines ----
  { kind: 'hotline', town: 'Province-wide', title: 'National Emergency Hotline', detail: 'Police, fire and medical emergencies anywhere in the Philippines.', phones: [{ label: '911', num: '911' }] },
  { kind: 'hotline', town: 'Province-wide', title: 'Philippine National Police', detail: 'Camarines Norte.', phones: [{ label: '0998-598-5951', num: '09985985951' }] },
  { kind: 'hotline', town: 'Province-wide', title: 'Bureau of Fire Protection', detail: 'Camarines Norte.', phones: [{ label: 'Smart 0908-881-2003', num: '09088812003' }, { label: 'Globe 0917-176-2709', num: '09171762709' }] },
  { kind: 'hotline', town: 'Province-wide', title: 'PDRRMO (Provincial Disaster Risk Reduction and Management Office)', detail: 'Disasters and rescue. Radio frequency 167.325 MHz.', phones: [{ label: 'Smart 0998-561-5388', num: '09985615388' }, { label: 'Globe 0917-583-9147', num: '09175839147' }] },
  { kind: 'hotline', town: 'Daet', title: 'Camarines Norte Provincial Hospital', detail: 'Provincial hospital.', phones: [{ label: '0917-710-0679', num: '09177100679' }] },
  { kind: 'hotline', town: 'Labo', title: 'Labo District Hospital', detail: 'District hospital.', phones: [{ label: '0998-354-7024', num: '09983547024' }] },
  { kind: 'hotline', town: 'Basud', title: 'MDRRMO Basud', detail: 'Municipal disaster response office.', phones: [{ label: '0995-131-0154', num: '09951310154' }] },
  { kind: 'hotline', town: 'Capalonga', title: 'MDRRMO Capalonga', detail: 'Municipal disaster response office.', phones: [{ label: '0965-625-9345', num: '09656259345' }, { label: '0928-150-4446', num: '09281504446' }] },
  { kind: 'hotline', town: 'Daet', title: 'MDRRMO Daet', detail: 'Municipal disaster response office.', phones: [{ label: '0977-802-3255', num: '09778023255' }, { label: '0912-855-5551', num: '09128555551' }] },
  { kind: 'hotline', town: 'Jose Panganiban', title: 'MDRRMO Jose Panganiban', detail: 'Municipal disaster response office.', phones: [{ label: '0920-652-2620', num: '09206522620' }, { label: '0961-716-3626', num: '09617163626' }] },
  { kind: 'hotline', town: 'Labo', title: 'MDRRMO Labo', detail: 'Municipal disaster response office.', phones: [{ label: '0950-868-7045', num: '09508687045' }, { label: '0907-673-1131', num: '09076731131' }] },
  { kind: 'hotline', town: 'Mercedes', title: 'MDRRMO Mercedes', detail: 'Municipal disaster response office.', phones: [{ label: '0929-709-0494', num: '09297090494' }] },
  { kind: 'hotline', town: 'Paracale', title: 'MDRRMO Paracale', detail: 'Municipal disaster response office.', phones: [{ label: '0998-435-8769', num: '09984358769' }, { label: '0946-998-7576', num: '09469987576' }] },
  { kind: 'hotline', town: 'San Lorenzo Ruiz', title: 'MDRRMO San Lorenzo Ruiz', detail: 'Municipal disaster response office.', phones: [{ label: '0950-356-2460', num: '09503562460' }] },
  { kind: 'hotline', town: 'San Vicente', title: 'MDRRMO San Vicente', detail: 'Municipal disaster response office.', phones: [{ label: '0910-228-0646', num: '09102280646' }, { label: '0998-577-3706', num: '09985773706' }] },
  { kind: 'hotline', town: 'Santa Elena', title: 'MDRRMO Santa Elena', detail: 'Municipal disaster response office.', phones: [{ label: '0908-355-7659', num: '09083557659' }, { label: '0977-473-0923', num: '09774730923' }] },
  { kind: 'hotline', town: 'Talisay', title: 'MDRRMO Talisay', detail: 'Municipal disaster response office.', phones: [{ label: '0908-103-3540', num: '09081033540' }, { label: '0909-063-5567', num: '09090635567' }] },
  { kind: 'hotline', town: 'Vinzons', title: 'MDRRMO Vinzons', detail: 'Municipal disaster response office.', phones: [{ label: '0998-544-0115', num: '09985440115' }, { label: '0929-261-3031', num: '09292613031' }] }
];
