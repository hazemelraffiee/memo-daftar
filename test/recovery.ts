import { openDatabaseSync } from 'expo-sqlite';
import { connectPassages, type Passages } from '@/passages/PassageProvider';
import { version } from '../scripts/data/synthetic.json';

export function recoverySource(): Passages {
  const client = openDatabaseSync(':memory:');
  client.execSync(`CREATE TABLE meta(key,value);
    INSERT INTO meta VALUES('data_version','${version}');
    CREATE TABLE ayah(gid INTEGER PRIMARY KEY,surah,number,page,juz,hizb,quarter,first_word,last_word,aya_text);
    WITH RECURSIVE seq(i) AS (VALUES(0) UNION ALL SELECT i+1 FROM seq WHERE i<6235)
    INSERT INTO ayah SELECT i+1,i/55+1,i%55+1,i/10+1,i/200+1,i/100+1,i/25+1,i+1,i+1,'x' FROM seq;
    CREATE TABLE word(gid INTEGER PRIMARY KEY,ayah,start_byte,end_byte);
    INSERT INTO word SELECT gid,gid,0,1 FROM ayah;`);
  return {
    ...connectPassages(client),
    counts: { surahs: 114, ayahs: 6236, words: 6236, groups: 0, pairs: 0 },
  };
}
