const G = '../glb/', R = /interior|dash|steer|seat|gear/i;
export const DAFTAR = {
  suv: { berkas: G + '2866efdfa943484391ef8313768e074d.glb', panjang: 4.35, depan: /^light/, belakang: /interior/ },
  kota: { berkas: G + '055ff8a21b8d4d279debca089e2fafcd.glb', panjang: 4.03, depan: /headlights/, belakang: /door_rear/ },
  truk: { berkas: G + '663a0953c038434a918cb85725c88ffa.glb', panjang: 6.0, depan: /^Headlights\//, belakang: /^Taillights/, buang: /badge/i },
  jip: { berkas: G + '22732575b0644cc9b65cf21857288189.glb', panjang: 4.3, depan: /Wheel_F/, belakang: /Wheel_R/ },
  pikap: { berkas: G + '6c48c94be8974dc7a5932f697c0ba68f.glb', panjang: 4.9, depan: /Wheel_F/, belakang: /Wheel_R/, buang: /badge/i },
  sedan: { berkas: G + '5c17c582ef9549798f694b660feea42a.glb', panjang: 4.4, depan: /Wheel_F/, belakang: /Wheel_R/, buang: /badge/i },
  angkot: { berkas: G + '5c0007c0c6ed4d298b8c80646efa09d2.glb', panjang: 3.4, depan: /Headlights/, belakang: /^Stops/, buang: /SUZUKI|S Logo|Antenna|Fender/, roda: /Tire/ },
  bus: { berkas: G + 'fda12812ab1147b79c1a6c7aa3adc5f8.glb', panjang: 11.8, depan: /lampu_depan/, belakang: /lampu_blkng/, roda: /\/ban\// },
  super: { berkas: '../CarConcept.glb', panjang: 4.6, depan: /WheelFront/, belakang: /WheelRear/, roda: /WheelFront|WheelRear/ },
};
