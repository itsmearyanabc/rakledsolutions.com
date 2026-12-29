// Transcribed from the four specification sheets that were pictures on the WordPress site.
type V = string | (string | [string, number])[];
type Sheet = { title: string; rows: [group: string, label: string, value: V][] };
const common = (o: { bright: V; beam: string; max: V; avg: V; refresh: string; work: string; store: string }): Sheet['rows'] => [
  ['Optical', 'Single-dot Brightness Calibration', 'Support'], ['Optical', 'White Balance Brightness (nits)', o.bright], ['Optical', 'CCT (K)', '6500K (1000K–9500K Adjustable)'], ['Optical', 'Beam Angle (Hor°/Ver°)', o.beam], ['Optical', 'Contrast', '5000 : 1'],
  ['Electronic', 'Max Power Consumption (W/m²)', o.max], ['Electronic', 'Average Power Consumption (W/m²)', o.avg], ['Electronic', 'Power Supply Input Voltage', 'AC90–132V / AC186–264V, Frequency 47-63 (Hz)'],
  ['Performance', 'Frequency (Hz)', '60'], ['Performance', 'Refresh (Hz)', o.refresh], ['Performance', 'Video Support', '2K HD, 4K UHD'],
  ['Environment', 'Life Span (hrs)', '100000Hrs'], ['Environment', 'Working Temperature / Humidity Range (℃/RH)', o.work], ['Environment', 'Storage Temperature / Humidity Range (℃/RH)', o.store],
];
const indoor = { bright: '≥500 CD/m²', beam: '140° / 140°', refresh: '3840', work: '-20℃ to +45℃ / 10%–80%RH, based on coated version', store: '-20℃ to +50℃ / 10%–85%RH, based on coated version' };
const outdoor = { beam: '140° / Looking up 70°, Looking down 40°', refresh: '1920', work: '-20℃ to +50℃ / 10%–80%RH', store: '-20℃ to +55℃ / 10%–85%RH' };
export const sheets: Record<string, Sheet> = {
  '2024/11/Indoor-1.png': { title: 'Indoor, 1.25 mm to 2 mm pitch', rows: [
    ['Module', 'LED', ['SMD1010', 'SMD1212', 'SMD1515', 'SMD1515']], ['Module', 'Pixel Pitch', ['1.25mm', '1.538mm', '1.839mm', '2mm']], ['Module', 'Module Resolution (W × H)', ['256×128', '208×104', '174×87', '160×80']], ['Module', 'Module Dimension (W × H)', '320×160'], ['Module', 'Module Weight (kg)', ['0.48±0.02', '0.49±0.02', '0.42±0.02', '0.45±0.02']],
    ...common({ ...indoor, max: ['586', '488', '488', '488'], avg: ['195', '163', '163', '163'] }) ] },
  '2024/11/Indoor-2.png': { title: 'Indoor, 2.5 mm to 4 mm pitch', rows: [
    ['Module', 'LED', ['SMD2121', 'SMD2121', 'SMD2121', 'SMD2121']], ['Module', 'Pixel Pitch', ['2.5mm', '3mm', '3.076mm', '4mm']], ['Module', 'Module Resolution (W × H)', ['128×64', '64×64', '104×52', '80×40']], ['Module', 'Module Dimension (W × H)', ['320×160', '192×192', '320×160', '320×160']], ['Module', 'Module Weight (kg)', ['0.38±0.02', '0.23±0.02', '0.35±0.02', '0.46±0.02']],
    ...common({ ...indoor, max: ['488', '543', '488', '488'], avg: ['163', '180', '163', '163'] }) ] },
  '2024/11/outdoor.jpg': { title: 'Outdoor, 2.5 mm to 5 mm pitch', rows: [
    ['Module', 'LED', ['SMD1515', 'SMD1515', 'SMD1921', 'SMD1921']], ['Module', 'Pixel Pitch', ['2.5mm', '3.076mm', '4mm', '5mm']], ['Module', 'Module Resolution (W × H)', ['128×64', '104×52', '80×40', '64×32']], ['Module', 'Module Dimension (W × H)', '320×160'], ['Module', 'Module Weight (kg)', ['0.45±0.02', '0.43±0.02', '0.49±0.02', '0.48±0.02']],
    ...common({ ...outdoor, bright: ['4000–4500', '4500–5000', '5000–5500', '4500–5000'], max: '879', avg: '264' }) ] },
  '2024/11/Screenshot-2024-11-25-170925.png': { title: 'Outdoor, 6 mm to 10 mm pitch', rows: [
    ['Module', 'LED', ['SMD2727', 'SMD2727', 'SMD2727', 'SMD3535']], ['Module', 'Pixel Pitch', ['6mm', '6.667mm', '8mm', '10mm']], ['Module', 'Module Resolution (W × H)', ['32×32', '48×24', '40×20', '32×16']], ['Module', 'Module Dimension (W × H)', ['192×192', ['320×160', 3]]], ['Module', 'Module Weight (kg)', ['0.35±0.02', '0.45±0.02', '0.48±0.02', '0.47±0.02']],
    ...common({ ...outdoor, bright: ['4500–5000', '4500–5000', '4000–4500', '4000–4500'], max: ['895', '879', '879', '645'], avg: ['269', '264', '264', '194'] }) ] },
};
