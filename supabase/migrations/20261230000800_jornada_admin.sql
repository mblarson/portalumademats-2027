-- Offline clients send the original completion time in milliseconds. Older clients
-- omit the field. Their entries are estimated once, never from a later world save.
alter table public.jb_worlds add column checkpoint_times jsonb not null default '{}'
  check (jsonb_typeof(checkpoint_times)='object');
grant update(checkpoint_times) on public.jb_worlds to authenticated;

create table portal_private.jb_stages(
  world_id text not null, stage_id text not null, chapters text[] not null,
  primary key(world_id, stage_id)
);
create table portal_private.jb_checkins(
  user_id uuid not null, world_id text not null, stage_id text not null,
  completed_on date, estimated boolean not null,
  primary key(user_id,world_id,stage_id),
  foreign key(user_id,world_id) references public.jb_worlds on delete cascade
);
revoke all on portal_private.jb_stages, portal_private.jb_checkins from public,anon,authenticated;
alter table portal_private.jb_stages enable row level security;
alter table portal_private.jb_checkins enable row level security;

-- Snapshot of jornada/library.js. Checked against the game in jornada/admin.test.js.
insert into portal_private.jb_stages values
('GEN-ORIGINS','GEN-BEGIN','{GEN.1,GEN.2}'),
('GEN-ORIGINS','GEN-FALL','{GEN.3,GEN.4,GEN.5}'),
('GEN-ORIGINS','GEN-FLOOD','{GEN.6,GEN.7,GEN.8}'),
('GEN-ORIGINS','GEN-COVENANT','{GEN.9,GEN.10}'),
('GEN-ORIGINS','GEN-BABEL','{GEN.11}'),
('JB-02','JOB-1','{JOB.1,JOB.2,JOB.3}'),
('JB-02','JOB-4','{JOB.4,JOB.5,JOB.6,JOB.7}'),
('JB-02','JOB-8','{JOB.8,JOB.9,JOB.10}'),
('JB-02','JOB-11','{JOB.11,JOB.12,JOB.13,JOB.14}'),
('JB-02','JOB-15','{JOB.15,JOB.16,JOB.17,JOB.18}'),
('JB-02','JOB-19','{JOB.19,JOB.20,JOB.21}'),
('JB-02','JOB-22','{JOB.22,JOB.23,JOB.24,JOB.25}'),
('JB-02','JOB-26','{JOB.26,JOB.27,JOB.28}'),
('JB-02','JOB-29','{JOB.29,JOB.30,JOB.31}'),
('JB-02','JOB-32','{JOB.32,JOB.33,JOB.34,JOB.35}'),
('JB-02','JOB-36','{JOB.36,JOB.37,JOB.38}'),
('JB-02','JOB-39','{JOB.39,JOB.40,JOB.41,JOB.42}'),
('JB-02','GEN-12','{GEN.12,GEN.13,GEN.14,GEN.15}'),
('JB-02','GEN-16','{GEN.16,GEN.17,GEN.18}'),
('JB-02','GEN-19','{GEN.19,GEN.20,GEN.21}'),
('JB-02','GEN-22','{GEN.22,GEN.23,GEN.24}'),
('JB-02','GEN-25','{GEN.25,GEN.26,GEN.27}'),
('JB-02','GEN-28','{GEN.28,GEN.29,GEN.30,GEN.31}'),
('JB-02','GEN-32','{GEN.32,GEN.33,GEN.34,GEN.35}'),
('JB-02','GEN-36','{GEN.36,GEN.37,GEN.38}'),
('JB-02','GEN-39','{GEN.39,GEN.40,GEN.41}'),
('JB-02','GEN-42','{GEN.42,GEN.43,GEN.44,GEN.45}'),
('JB-02','GEN-46','{GEN.46,GEN.47}'),
('JB-02','GEN-48','{GEN.48,GEN.49,GEN.50}'),
('JB-03','EXO-1','{EXO.1,EXO.2,EXO.3,EXO.4}'),
('JB-03','EXO-5','{EXO.5,EXO.6,EXO.7}'),
('JB-03','EXO-8','{EXO.8,EXO.9,EXO.10}'),
('JB-03','EXO-11','{EXO.11,EXO.12,EXO.13}'),
('JB-03','EXO-14','{EXO.14,EXO.15,EXO.16}'),
('JB-03','EXO-17','{EXO.17,EXO.18,EXO.19,EXO.20}'),
('JB-03','EXO-21','{EXO.21,EXO.22,EXO.23,EXO.24}'),
('JB-03','EXO-25','{EXO.25,EXO.26,EXO.27}'),
('JB-03','EXO-28','{EXO.28,EXO.29,EXO.30,EXO.31}'),
('JB-03','EXO-32','{EXO.32,EXO.33,EXO.34}'),
('JB-03','EXO-35','{EXO.35,EXO.36,EXO.37}'),
('JB-03','EXO-38','{EXO.38,EXO.39,EXO.40}'),
('JB-03','LEV-1','{LEV.1,LEV.2,LEV.3,LEV.4}'),
('JB-03','LEV-5','{LEV.5,LEV.6,LEV.7}'),
('JB-03','LEV-8','{LEV.8,LEV.9,LEV.10}'),
('JB-03','LEV-11','{LEV.11,LEV.12,LEV.13}'),
('JB-03','LEV-14','{LEV.14,LEV.15,LEV.16}'),
('JB-03','LEV-17','{LEV.17,LEV.18,LEV.19}'),
('JB-03','LEV-20','{LEV.20,LEV.21,LEV.22,LEV.23}'),
('JB-03','LEV-24','{LEV.24,LEV.25,LEV.26,LEV.27}'),
('JB-03','NUM-1','{NUM.1,NUM.2,NUM.3,NUM.4}'),
('JB-03','NUM-5','{NUM.5,NUM.6,NUM.7}'),
('JB-03','NUM-8','{NUM.8,NUM.9,NUM.10}'),
('JB-03','NUM-11','{NUM.11,NUM.12,NUM.13,NUM.14}'),
('JB-03','NUM-15','{NUM.15,NUM.16,NUM.17,NUM.18}'),
('JB-03','NUM-19','{NUM.19,NUM.20,NUM.21}'),
('JB-03','NUM-22','{NUM.22,NUM.23,NUM.24,NUM.25}'),
('JB-03','NUM-26','{NUM.26,NUM.27,NUM.28,NUM.29}'),
('JB-03','NUM-30','{NUM.30,NUM.31,NUM.32}'),
('JB-03','NUM-33','{NUM.33,NUM.34,NUM.35,NUM.36}'),
('JB-03','PSA-90','{PSA.90}'),
('JB-03','DEU-1','{DEU.1,DEU.2,DEU.3,DEU.4}'),
('JB-03','DEU-5','{DEU.5,DEU.6,DEU.7}'),
('JB-03','DEU-8','{DEU.8,DEU.9,DEU.10,DEU.11}'),
('JB-03','DEU-12','{DEU.12,DEU.13,DEU.14,DEU.15}'),
('JB-03','DEU-16','{DEU.16,DEU.17,DEU.18,DEU.19}'),
('JB-03','DEU-20','{DEU.20,DEU.21,DEU.22}'),
('JB-03','DEU-23','{DEU.23,DEU.24,DEU.25,DEU.26}'),
('JB-03','DEU-27','{DEU.27,DEU.28,DEU.29,DEU.30}'),
('JB-03','DEU-31','{DEU.31,DEU.32,DEU.33,DEU.34}'),
('JB-04','JOS-1','{JOS.1,JOS.2,JOS.3,JOS.4}'),
('JB-04','JOS-5','{JOS.5,JOS.6,JOS.7,JOS.8}'),
('JB-04','JOS-9','{JOS.9,JOS.10,JOS.11,JOS.12}'),
('JB-04','JOS-13','{JOS.13,JOS.14,JOS.15,JOS.16}'),
('JB-04','JOS-17','{JOS.17,JOS.18,JOS.19,JOS.20}'),
('JB-04','JOS-21','{JOS.21,JOS.22,JOS.23,JOS.24}'),
('JB-04','JDG-1','{JDG.1,JDG.2,JDG.3,JDG.4}'),
('JB-04','JDG-5','{JDG.5,JDG.6,JDG.7,JDG.8}'),
('JB-04','JDG-9','{JDG.9,JDG.10,JDG.11,JDG.12}'),
('JB-04','JDG-13','{JDG.13,JDG.14,JDG.15,JDG.16}'),
('JB-04','JDG-17','{JDG.17,JDG.18,JDG.19,JDG.20,JDG.21}'),
('JB-04','RUT-1','{RUT.1,RUT.2,RUT.3,RUT.4}'),
('JB-05','1CH-1','{1CH.1,1CH.2,1CH.3,1CH.4}'),
('JB-05','1CH-5','{1CH.5,1CH.6,1CH.7,1CH.8,1CH.9}'),
('JB-05','1SA-1','{1SA.1,1SA.2,1SA.3,1SA.4}'),
('JB-05','1SA-5','{1SA.5,1SA.6,1SA.7,1SA.8}'),
('JB-05','1SA-9','{1SA.9,1SA.10,1SA.11,1SA.12}'),
('JB-05','1SA-13','{1SA.13,1SA.14,1SA.15,1SA.16}'),
('JB-05','1SA-17','{1SA.17,1SA.18,1SA.19,1SA.20}'),
('JB-05','1SA-21','{1SA.21,1SA.22,1SA.23,1SA.24}'),
('JB-05','1SA-25','{1SA.25,1SA.26,1SA.27}'),
('JB-05','1SA-28','{1SA.28,1SA.29,1SA.30,1SA.31}'),
('JB-05','PSA-1','{PSA.1,PSA.2,PSA.3,PSA.4,PSA.5}'),
('JB-05','PSA-6','{PSA.6,PSA.7,PSA.8,PSA.9}'),
('JB-05','PSA-10','{PSA.10,PSA.11,PSA.12,PSA.13}'),
('JB-05','PSA-14','{PSA.14,PSA.15,PSA.16,PSA.17}'),
('JB-05','PSA-18','{PSA.18,PSA.19,PSA.20,PSA.21}'),
('JB-05','PSA-22','{PSA.22,PSA.23,PSA.24,PSA.25}'),
('JB-05','PSA-26','{PSA.26,PSA.27,PSA.28,PSA.29}'),
('JB-05','PSA-30','{PSA.30,PSA.31,PSA.32,PSA.33}'),
('JB-05','PSA-34','{PSA.34,PSA.35,PSA.36,PSA.37}'),
('JB-05','PSA-38','{PSA.38,PSA.39,PSA.40,PSA.41}'),
('JB-05','2SA-1','{2SA.1,2SA.2,2SA.3,2SA.4}'),
('JB-05','2SA-5','{2SA.5,2SA.6,2SA.7,2SA.8}'),
('JB-05','2SA-9','{2SA.9,2SA.10,2SA.11,2SA.12}'),
('JB-05','2SA-13','{2SA.13,2SA.14,2SA.15,2SA.16}'),
('JB-05','2SA-17','{2SA.17,2SA.18,2SA.19,2SA.20}'),
('JB-05','2SA-21','{2SA.21,2SA.22,2SA.23,2SA.24}'),
('JB-05','1CH-10','{1CH.10,1CH.11,1CH.12,1CH.13}'),
('JB-05','1CH-14','{1CH.14,1CH.15,1CH.16,1CH.17}'),
('JB-05','1CH-18','{1CH.18,1CH.19,1CH.20,1CH.21}'),
('JB-05','1CH-22','{1CH.22,1CH.23,1CH.24,1CH.25}'),
('JB-05','1CH-26','{1CH.26,1CH.27,1CH.28,1CH.29}'),
('JB-05','PSA-42','{PSA.42,PSA.43,PSA.44,PSA.45}'),
('JB-05','PSA-46','{PSA.46,PSA.47,PSA.48,PSA.49}'),
('JB-05','PSA-50','{PSA.50,PSA.51,PSA.52,PSA.53}'),
('JB-05','PSA-54','{PSA.54,PSA.55,PSA.56,PSA.57}'),
('JB-05','PSA-58','{PSA.58,PSA.59,PSA.60,PSA.61}'),
('JB-05','PSA-62','{PSA.62,PSA.63,PSA.64,PSA.65}'),
('JB-05','PSA-66','{PSA.66,PSA.67,PSA.68,PSA.69}'),
('JB-05','PSA-70','{PSA.70,PSA.71,PSA.72,PSA.73}'),
('JB-05','PSA-74','{PSA.74,PSA.75,PSA.76,PSA.77}'),
('JB-05','PSA-78','{PSA.78,PSA.79,PSA.80,PSA.81}'),
('JB-05','PSA-82','{PSA.82,PSA.83,PSA.84,PSA.85}'),
('JB-05','PSA-86','{PSA.86,PSA.87,PSA.88,PSA.89}'),
('JB-05','1KI-1','{1KI.1,1KI.2,1KI.3}'),
('JB-05','1KI-4','{1KI.4,1KI.5,1KI.6,1KI.7}'),
('JB-05','1KI-8','{1KI.8,1KI.9,1KI.10,1KI.11}'),
('JB-05','2CH-1','{2CH.1,2CH.2,2CH.3}'),
('JB-05','2CH-4','{2CH.4,2CH.5,2CH.6}'),
('JB-05','2CH-7','{2CH.7,2CH.8,2CH.9}'),
('JB-05','PSA-91','{PSA.91,PSA.92,PSA.93,PSA.94}'),
('JB-05','PSA-95','{PSA.95,PSA.96,PSA.97,PSA.98}'),
('JB-05','PSA-99','{PSA.99,PSA.100,PSA.101,PSA.102}'),
('JB-05','PSA-103','{PSA.103,PSA.104,PSA.105,PSA.106}'),
('JB-05','PSA-107','{PSA.107,PSA.108,PSA.109,PSA.110}'),
('JB-05','PSA-111','{PSA.111,PSA.112,PSA.113,PSA.114}'),
('JB-05','PSA-115','{PSA.115,PSA.116,PSA.117,PSA.118}'),
('JB-05','PSA-119','{PSA.119,PSA.120,PSA.121}'),
('JB-05','PSA-122','{PSA.122,PSA.123,PSA.124,PSA.125}'),
('JB-05','PSA-126','{PSA.126,PSA.127,PSA.128,PSA.129}'),
('JB-05','PSA-130','{PSA.130,PSA.131,PSA.132,PSA.133}'),
('JB-05','PSA-134','{PSA.134,PSA.135,PSA.136,PSA.137}'),
('JB-05','PSA-138','{PSA.138,PSA.139,PSA.140,PSA.141}'),
('JB-05','PSA-142','{PSA.142,PSA.143,PSA.144,PSA.145}'),
('JB-05','PSA-146','{PSA.146,PSA.147,PSA.148,PSA.149,PSA.150}'),
('JB-05','SNG-1','{SNG.1,SNG.2,SNG.3,SNG.4}'),
('JB-05','SNG-5','{SNG.5,SNG.6,SNG.7,SNG.8}'),
('JB-05','PRO-1','{PRO.1,PRO.2,PRO.3,PRO.4}'),
('JB-05','PRO-5','{PRO.5,PRO.6,PRO.7,PRO.8}'),
('JB-05','PRO-9','{PRO.9,PRO.10,PRO.11,PRO.12}'),
('JB-05','PRO-13','{PRO.13,PRO.14,PRO.15,PRO.16}'),
('JB-05','PRO-17','{PRO.17,PRO.18,PRO.19,PRO.20}'),
('JB-05','PRO-21','{PRO.21,PRO.22,PRO.23,PRO.24}'),
('JB-05','PRO-25','{PRO.25,PRO.26,PRO.27,PRO.28}'),
('JB-05','PRO-29','{PRO.29,PRO.30,PRO.31}'),
('JB-05','ECC-1','{ECC.1,ECC.2,ECC.3,ECC.4}'),
('JB-05','ECC-5','{ECC.5,ECC.6,ECC.7,ECC.8}'),
('JB-05','ECC-9','{ECC.9,ECC.10,ECC.11,ECC.12}'),
('JB-06','1KI-12','{1KI.12,1KI.13,1KI.14,1KI.15}'),
('JB-06','1KI-16','{1KI.16,1KI.17,1KI.18}'),
('JB-06','1KI-19','{1KI.19,1KI.20,1KI.21,1KI.22}'),
('JB-06','2CH-10','{2CH.10,2CH.11,2CH.12,2CH.13,2CH.14}'),
('JB-06','2CH-15','{2CH.15,2CH.16,2CH.17,2CH.18}'),
('JB-06','2CH-19','{2CH.19,2CH.20,2CH.21,2CH.22}'),
('JB-06','2CH-23','{2CH.23,2CH.24,2CH.25}'),
('JB-06','2CH-26','{2CH.26,2CH.27,2CH.28}'),
('JB-06','2KI-1','{2KI.1,2KI.2,2KI.3,2KI.4}'),
('JB-06','2KI-5','{2KI.5,2KI.6,2KI.7,2KI.8}'),
('JB-06','2KI-9','{2KI.9,2KI.10,2KI.11,2KI.12}'),
('JB-06','2KI-13','{2KI.13,2KI.14,2KI.15,2KI.16,2KI.17}'),
('JB-06','JOL-1','{JOL.1,JOL.2,JOL.3}'),
('JB-06','JON-1','{JON.1,JON.2,JON.3,JON.4}'),
('JB-06','AMO-1','{AMO.1,AMO.2,AMO.3,AMO.4}'),
('JB-06','AMO-5','{AMO.5,AMO.6,AMO.7,AMO.8,AMO.9}'),
('JB-06','HOS-1','{HOS.1,HOS.2,HOS.3,HOS.4}'),
('JB-06','HOS-5','{HOS.5,HOS.6,HOS.7,HOS.8,HOS.9}'),
('JB-06','HOS-10','{HOS.10,HOS.11,HOS.12,HOS.13,HOS.14}'),
('JB-06','ISA-1','{ISA.1,ISA.2,ISA.3,ISA.4}'),
('JB-06','ISA-5','{ISA.5,ISA.6,ISA.7,ISA.8}'),
('JB-06','ISA-9','{ISA.9,ISA.10,ISA.11,ISA.12}'),
('JB-06','ISA-13','{ISA.13,ISA.14,ISA.15,ISA.16}'),
('JB-06','ISA-17','{ISA.17,ISA.18,ISA.19,ISA.20}'),
('JB-06','ISA-21','{ISA.21,ISA.22,ISA.23,ISA.24}'),
('JB-06','ISA-25','{ISA.25,ISA.26,ISA.27,ISA.28}'),
('JB-06','ISA-29','{ISA.29,ISA.30,ISA.31,ISA.32}'),
('JB-06','ISA-33','{ISA.33,ISA.34,ISA.35}'),
('JB-06','ISA-36','{ISA.36,ISA.37,ISA.38,ISA.39}'),
('JB-06','ISA-40','{ISA.40,ISA.41,ISA.42,ISA.43}'),
('JB-06','ISA-44','{ISA.44,ISA.45,ISA.46,ISA.47}'),
('JB-06','ISA-48','{ISA.48,ISA.49,ISA.50,ISA.51}'),
('JB-06','ISA-52','{ISA.52,ISA.53,ISA.54,ISA.55}'),
('JB-06','ISA-56','{ISA.56,ISA.57,ISA.58,ISA.59}'),
('JB-06','ISA-60','{ISA.60,ISA.61,ISA.62,ISA.63}'),
('JB-06','ISA-64','{ISA.64,ISA.65,ISA.66}'),
('JB-06','MIC-1','{MIC.1,MIC.2,MIC.3}'),
('JB-06','MIC-4','{MIC.4,MIC.5,MIC.6,MIC.7}'),
('JB-07','2KI-18','{2KI.18,2KI.19,2KI.20,2KI.21}'),
('JB-07','2KI-22','{2KI.22,2KI.23,2KI.24,2KI.25}'),
('JB-07','2CH-29','{2CH.29,2CH.30,2CH.31,2CH.32}'),
('JB-07','2CH-33','{2CH.33,2CH.34,2CH.35,2CH.36}'),
('JB-07','NAM-1','{NAM.1,NAM.2,NAM.3}'),
('JB-07','ZEP-1','{ZEP.1,ZEP.2,ZEP.3}'),
('JB-07','HAB-1','{HAB.1,HAB.2,HAB.3}'),
('JB-07','JER-1','{JER.1,JER.2,JER.3,JER.4}'),
('JB-07','JER-5','{JER.5,JER.6,JER.7,JER.8}'),
('JB-07','JER-9','{JER.9,JER.10,JER.11,JER.12}'),
('JB-07','JER-13','{JER.13,JER.14,JER.15,JER.16}'),
('JB-07','JER-17','{JER.17,JER.18,JER.19,JER.20}'),
('JB-07','JER-21','{JER.21,JER.22,JER.23,JER.24}'),
('JB-07','JER-25','{JER.25,JER.26,JER.27,JER.28}'),
('JB-07','JER-29','{JER.29,JER.30,JER.31,JER.32}'),
('JB-07','JER-33','{JER.33,JER.34,JER.35,JER.36}'),
('JB-07','JER-37','{JER.37,JER.38,JER.39,JER.40}'),
('JB-07','JER-41','{JER.41,JER.42,JER.43,JER.44}'),
('JB-07','JER-45','{JER.45,JER.46,JER.47,JER.48}'),
('JB-07','JER-49','{JER.49,JER.50,JER.51,JER.52}'),
('JB-08','LAM-1','{LAM.1,LAM.2,LAM.3,LAM.4,LAM.5}'),
('JB-08','OBA-1','{OBA.1}'),
('JB-08','EZK-1','{EZK.1,EZK.2,EZK.3,EZK.4}'),
('JB-08','EZK-5','{EZK.5,EZK.6,EZK.7,EZK.8}'),
('JB-08','EZK-9','{EZK.9,EZK.10,EZK.11,EZK.12}'),
('JB-08','EZK-13','{EZK.13,EZK.14,EZK.15,EZK.16}'),
('JB-08','EZK-17','{EZK.17,EZK.18,EZK.19,EZK.20}'),
('JB-08','EZK-21','{EZK.21,EZK.22,EZK.23,EZK.24}'),
('JB-08','EZK-25','{EZK.25,EZK.26,EZK.27,EZK.28}'),
('JB-08','EZK-29','{EZK.29,EZK.30,EZK.31,EZK.32}'),
('JB-08','EZK-33','{EZK.33,EZK.34,EZK.35,EZK.36}'),
('JB-08','EZK-37','{EZK.37,EZK.38,EZK.39,EZK.40}'),
('JB-08','EZK-41','{EZK.41,EZK.42,EZK.43,EZK.44}'),
('JB-08','EZK-45','{EZK.45,EZK.46,EZK.47,EZK.48}'),
('JB-08','DAN-1','{DAN.1,DAN.2,DAN.3,DAN.4}'),
('JB-08','DAN-5','{DAN.5,DAN.6,DAN.7,DAN.8}'),
('JB-08','DAN-9','{DAN.9,DAN.10,DAN.11,DAN.12}'),
('JB-09','EZR-1','{EZR.1,EZR.2,EZR.3}'),
('JB-09','HAG-1','{HAG.1,HAG.2}'),
('JB-09','ZEC-1','{ZEC.1,ZEC.2,ZEC.3,ZEC.4}'),
('JB-09','ZEC-5','{ZEC.5,ZEC.6,ZEC.7,ZEC.8}'),
('JB-09','EZR-4','{EZR.4,EZR.5,EZR.6}'),
('JB-09','ZEC-9','{ZEC.9,ZEC.10,ZEC.11}'),
('JB-09','ZEC-12','{ZEC.12,ZEC.13,ZEC.14}'),
('JB-09','EST-1','{EST.1,EST.2,EST.3}'),
('JB-09','EST-4','{EST.4,EST.5,EST.6}'),
('JB-09','EST-7','{EST.7,EST.8,EST.9,EST.10}'),
('JB-09','EZR-7','{EZR.7,EZR.8,EZR.9,EZR.10}'),
('JB-09','NEH-1','{NEH.1,NEH.2,NEH.3,NEH.4}'),
('JB-09','NEH-5','{NEH.5,NEH.6,NEH.7,NEH.8}'),
('JB-09','NEH-9','{NEH.9,NEH.10,NEH.11,NEH.12,NEH.13}'),
('JB-09','MAL-1','{MAL.1,MAL.2,MAL.3,MAL.4}'),
('JB-10','MAT-1','{MAT.1,MAT.2,MAT.3,MAT.4}'),
('JB-10','MAT-5','{MAT.5,MAT.6,MAT.7}'),
('JB-10','MAT-8','{MAT.8,MAT.9,MAT.10}'),
('JB-10','MAT-11','{MAT.11,MAT.12,MAT.13}'),
('JB-10','MAT-14','{MAT.14,MAT.15,MAT.16,MAT.17}'),
('JB-10','MAT-18','{MAT.18,MAT.19,MAT.20}'),
('JB-10','MAT-21','{MAT.21,MAT.22,MAT.23}'),
('JB-10','MAT-24','{MAT.24,MAT.25}'),
('JB-10','MAT-26','{MAT.26,MAT.27,MAT.28}'),
('JB-10','MRK-1','{MRK.1,MRK.2,MRK.3,MRK.4}'),
('JB-10','MRK-5','{MRK.5,MRK.6,MRK.7,MRK.8}'),
('JB-10','MRK-9','{MRK.9,MRK.10,MRK.11,MRK.12}'),
('JB-10','MRK-13','{MRK.13,MRK.14,MRK.15,MRK.16}'),
('JB-10','LUK-1','{LUK.1,LUK.2,LUK.3,LUK.4}'),
('JB-10','LUK-5','{LUK.5,LUK.6,LUK.7,LUK.8}'),
('JB-10','LUK-9','{LUK.9,LUK.10,LUK.11,LUK.12}'),
('JB-10','LUK-13','{LUK.13,LUK.14,LUK.15,LUK.16}'),
('JB-10','LUK-17','{LUK.17,LUK.18,LUK.19,LUK.20}'),
('JB-10','LUK-21','{LUK.21,LUK.22,LUK.23,LUK.24}'),
('JB-10','JHN-1','{JHN.1,JHN.2,JHN.3,JHN.4}'),
('JB-10','JHN-5','{JHN.5,JHN.6,JHN.7,JHN.8}'),
('JB-10','JHN-9','{JHN.9,JHN.10,JHN.11,JHN.12}'),
('JB-10','JHN-13','{JHN.13,JHN.14,JHN.15,JHN.16}'),
('JB-10','JHN-17','{JHN.17,JHN.18,JHN.19,JHN.20,JHN.21}'),
('JB-11','ACT-1','{ACT.1,ACT.2,ACT.3,ACT.4}'),
('JB-11','ACT-5','{ACT.5,ACT.6,ACT.7}'),
('JB-11','ACT-8','{ACT.8,ACT.9,ACT.10}'),
('JB-11','ACT-11','{ACT.11,ACT.12,ACT.13,ACT.14}'),
('JB-11','JAS-1','{JAS.1,JAS.2,JAS.3,JAS.4,JAS.5}'),
('JB-11','GAL-1','{GAL.1,GAL.2,GAL.3}'),
('JB-11','GAL-4','{GAL.4,GAL.5,GAL.6}'),
('JB-11','ACT-15','{ACT.15,ACT.16,ACT.17,ACT.18}'),
('JB-11','1TH-1','{1TH.1,1TH.2,1TH.3,1TH.4,1TH.5}'),
('JB-11','2TH-1','{2TH.1,2TH.2,2TH.3}'),
('JB-11','ACT-19','{ACT.19}'),
('JB-11','1CO-1','{1CO.1,1CO.2,1CO.3,1CO.4}'),
('JB-11','1CO-5','{1CO.5,1CO.6,1CO.7,1CO.8}'),
('JB-11','1CO-9','{1CO.9,1CO.10,1CO.11,1CO.12}'),
('JB-11','1CO-13','{1CO.13,1CO.14,1CO.15,1CO.16}'),
('JB-11','ACT-20','{ACT.20}'),
('JB-11','2CO-1','{2CO.1,2CO.2,2CO.3,2CO.4}'),
('JB-11','2CO-5','{2CO.5,2CO.6,2CO.7,2CO.8}'),
('JB-11','2CO-9','{2CO.9,2CO.10,2CO.11,2CO.12,2CO.13}'),
('JB-11','ROM-1','{ROM.1,ROM.2,ROM.3,ROM.4}'),
('JB-11','ROM-5','{ROM.5,ROM.6,ROM.7,ROM.8}'),
('JB-11','ROM-9','{ROM.9,ROM.10,ROM.11,ROM.12}'),
('JB-11','ROM-13','{ROM.13,ROM.14,ROM.15,ROM.16}'),
('JB-11','ACT-21','{ACT.21,ACT.22,ACT.23,ACT.24}'),
('JB-11','ACT-25','{ACT.25,ACT.26,ACT.27,ACT.28}'),
('JB-12','EPH-1','{EPH.1,EPH.2,EPH.3}'),
('JB-12','EPH-4','{EPH.4,EPH.5,EPH.6}'),
('JB-12','COL-1','{COL.1,COL.2,COL.3,COL.4}'),
('JB-12','PHM-1','{PHM.1}'),
('JB-12','PHP-1','{PHP.1,PHP.2,PHP.3,PHP.4}'),
('JB-13','1TI-1','{1TI.1,1TI.2,1TI.3}'),
('JB-13','1TI-4','{1TI.4,1TI.5,1TI.6}'),
('JB-13','TIT-1','{TIT.1,TIT.2,TIT.3}'),
('JB-13','1PE-1','{1PE.1,1PE.2,1PE.3,1PE.4,1PE.5}'),
('JB-13','2TI-1','{2TI.1,2TI.2,2TI.3,2TI.4}'),
('JB-13','2PE-1','{2PE.1,2PE.2,2PE.3}'),
('JB-13','HEB-1','{HEB.1,HEB.2,HEB.3,HEB.4}'),
('JB-13','HEB-5','{HEB.5,HEB.6,HEB.7,HEB.8}'),
('JB-13','HEB-9','{HEB.9,HEB.10,HEB.11,HEB.12,HEB.13}'),
('JB-13','JUD-1','{JUD.1}'),
('JB-14','1JN-1','{1JN.1,1JN.2,1JN.3,1JN.4,1JN.5}'),
('JB-14','2JN-1','{2JN.1}'),
('JB-14','3JN-1','{3JN.1}'),
('JB-14','REV-1','{REV.1,REV.2,REV.3}'),
('JB-14','REV-4','{REV.4,REV.5,REV.6,REV.7}'),
('JB-14','REV-8','{REV.8,REV.9,REV.10,REV.11}'),
('JB-14','REV-12','{REV.12,REV.13,REV.14,REV.15}'),
('JB-14','REV-16','{REV.16,REV.17,REV.18,REV.19}'),
('JB-14','REV-20','{REV.20,REV.21,REV.22}');

create function portal_private.jb_day(ms text) returns date
language sql stable set search_path='' as $$
 select case when ms ~ '^[1-9][0-9]{12}$' then
   case when ms::bigint <= extract(epoch from now())*1000+60000
     then (to_timestamp(ms::bigint/1000.0) at time zone 'America/Campo_Grande')::date end
 end
$$;

create function portal_private.jb_record(w public.jb_worlds, previous text[])
returns void language sql set search_path='' as $$
 insert into portal_private.jb_checkins(user_id,world_id,stage_id,completed_on,estimated)
 select w.user_id,w.world_id,s.stage_id,coalesce(actual.finished,legacy.finished),actual.finished is null
 from portal_private.jb_stages s
 cross join lateral (select portal_private.jb_day(w.checkpoint_times->>s.stage_id) as finished) actual
 cross join lateral (
   select case when count(d)=cardinality(s.chapters) then max(d) end as finished
   from (
     select portal_private.jb_day(coalesce(ch->>'date',ch->>'clock')) as d
     from unnest(s.chapters) k cross join lateral (select w.chapters->k as ch) x
     where ch->>'done'='true'
   ) dates
 ) legacy
 where s.world_id=w.world_id and s.stage_id=any(w.completed_stages)
   and not (s.stage_id=any(previous))
 on conflict do nothing
$$;
create function portal_private.jb_after_completion() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if tg_op='INSERT' or new.completed_stages is distinct from old.completed_stages then
   perform portal_private.jb_record(new,coalesce(old.completed_stages,'{}'));
 end if;
 return new;
end $$;
revoke all on function portal_private.jb_day(text),portal_private.jb_record(public.jb_worlds,text[]),
  portal_private.jb_after_completion() from public,anon,authenticated;

create trigger jb_log_completion after insert or update of completed_stages on public.jb_worlds
for each row execute function portal_private.jb_after_completion();
do $$
declare w public.jb_worlds;
begin
 for w in select * from public.jb_worlds where cardinality(completed_stages)>0 loop
   perform portal_private.jb_record(w,'{}');
 end loop;
end $$;

-- Only an active portal admin can read the report. No direct grants on auth or game tables.
create function portal_private.jornada_report(mode text, term text, skip_rows integer)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare today date := (now() at time zone 'America/Campo_Grande')::date;
begin
 if not portal_private.admin_active() then return null; end if;
 return (
   with totals as (
     select user_id,count(*) as n,
       count(*) filter(where completed_on=today-3) as d1,
       count(*) filter(where completed_on=today-2) as d2,
       count(*) filter(where completed_on=today-1) as d3,
       bool_or(estimated and completed_on between today-3 and today-1) as inferred
     from portal_private.jb_checkins group by user_id
   ), players as materialized (
     select p.user_id, p.display_name as name,u.email,coalesce(t.n,0) as checkpoints,
       rank() over(order by coalesce(t.n,0) desc) as position,
       coalesce(least(t.d1,t.d2,t.d3)>0,false) as streak,
       array[coalesce(t.d1,0),coalesce(t.d2,0),coalesce(t.d3,0)] as days,
       coalesce(t.inferred,false) as estimated
     from public.jb_profiles p join auth.users u on p.user_id=u.id
     left join totals t on t.user_id=p.user_id
   ), filtered as materialized (
     select * from players
     where (mode='all' or (mode='ranking' and checkpoints>0) or (mode='streak' and streak))
       and strpos(lower(name||' '||coalesce(email,'')),lower(left(trim(term),100)))>0
   ), page as (
     select * from filtered order by case when mode<>'all' then position end,lower(name),user_id
     limit 25 offset greatest(skip_rows,0)
   )
   select jsonb_build_object(
     'dates',array[today-3,today-2,today-1],
     'total',count(*),'ranked',count(*) filter(where checkpoints>0),
     'streak',count(*) filter(where streak),'found',(select count(*) from filtered),
     'rows',coalesce((select jsonb_agg(to_jsonb(page) order by case when mode<>'all' then position end,lower(name),user_id) from page),'[]'::jsonb)
   ) from players
 );
end $$;
revoke all on function portal_private.jornada_report(text,text,integer) from public,authenticated;
grant execute on function portal_private.jornada_report(text,text,integer) to anon;
create function public.jornada_report(mode text, term text, skip_rows integer)
returns jsonb language sql stable security invoker set search_path=''
return portal_private.jornada_report(mode,term,skip_rows);
revoke all on function public.jornada_report(text,text,integer) from public,authenticated;
grant execute on function public.jornada_report(text,text,integer) to anon;
