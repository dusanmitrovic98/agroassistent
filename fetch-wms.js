import https from 'https';

https.get('https://a3.geosrbija.rs/share/wms?request=GetCapabilities&service=WMS', (res) => {
  let data = '';
  res.on('data', (chunk) => data += chunk);
  res.on('end', () => {
    const matches = data.match(/<Name>[^<]*parcel[^<]*<\/Name>/gi);
    console.log('Matches in share/wms:', matches);
  });
}).on('error', (e) => console.error(e));

https.get('https://a3.geosrbija.rs/wms?request=GetCapabilities&service=WMS', (res) => {
  let data = '';
  res.on('data', (chunk) => data += chunk);
  res.on('end', () => {
    const matches = data.match(/<Name>[^<]*parcel[^<]*<\/Name>/gi);
    console.log('Matches in /wms:', matches);
  });
}).on('error', (e) => console.error(e));
