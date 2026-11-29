import json
def seed():
  B='businesses/b1'
  m11={'days':{
   '2026-11-29':{'s':[{'i':'08:00','o':None}],'a':None,'n':''},
   '2026-11-26':{'s':[{'i':'08:00','o':'16:30'}],'a':None,'n':''},
   '2026-11-25':{'s':[{'i':'07:50','o':'17:02'}],'a':None,'n':'פגישה עם לקוח'},
   '2026-11-24':{'s':[],'a':{'t':'child','p':1},'n':'','f':True},
   '2026-11-23':{'s':[{'i':'08:00','o':'12:00','c':'ACME Ltd','t':'Support'},{'i':'12:30','o':'17:00'}],'a':None,'n':''},
   '2026-11-20':{'s':[{'i':'08:00','o':'12:30'}],'a':{'t':'vac','p':0.5},'n':'','r':True},
   '2026-11-10':{'s':[{'i':'09:00','o':'18:00'}],'a':None,'n':'','e':True},
  }}
  m10={'days':{'2026-10-05':{'s':[{'i':'08:00','o':'17:00'}],'a':None,'n':''},'2026-10-06':{'s':[],'a':{'t':'sick','p':1},'n':''}}}
  e={'days':{'2026-11-25':{'s':[{'i':'09:00','o':'15:00'}],'a':None,'n':''},'2026-11-26':{'s':[],'a':{'t':'sick','p':1},'n':''}}}
  d={
   'admins/meir@x.com':{'role':'owner'},
   'businesses/b1':{'name':'BIZNET','createdAt':'2026-11-01','joinOpen':True,'active':True,'migration':False},
   'businesses/b2':{'name':'עסק שני','createdAt':'2026-11-02','joinOpen':False,'active':True,'migration':False},
   'memberships/u1_b1':{'uid':'u1','bid':'b1','code':'h','at':'2026-11-01'},
   'memberships/u1_b2':{'uid':'u1','bid':'b2','code':'h','at':'2026-11-01'},
   'memberships/u2_b1':{'uid':'u2','bid':'b1','code':'h','at':'2026-11-01'},
   'memberships/u3_b1':{'uid':'u3','bid':'b1','code':'h','at':'2026-11-01'},
   'ownerData/b1':{'codeHash':'abc'},
   'joinCodes/abc':{'bid':'b1','active':True},
   B+'/admins/meir@x.com':{'role':'admin'},
   B+'/org/u1':{'manager':'','ancestors':[],'blocked':False,'name':'מאיר'},
   B+'/org/u2':{'manager':'u1','ancestors':['u1'],'blocked':False,'name':'דנה'},
   B+'/users/u1':{'name':'מאיר','email':'meir@x.com','lastSeen':'2026-11-28'},
   B+'/users/u2':{'name':'דנה','email':'dana@x.com','lastSeen':'2026-11-28'},
   B+'/users/u3':{'name':'יוסי','email':'yossi@x.com','lastSeen':'2026-11-28'},
   B+'/users/u1/data/m-2026-11':m11,
   B+'/users/u1/data/m-2026-10':m10,
   B+'/users/u1/data/settings':{'std':9,'thu':8.5,'nsUser':{'name':'100 Meir','customer':'','task':''}},
   B+'/users/u2/data/m-2026-11':e,
   B+'/users/u1/files/2026-11-24':{'name':'note.jpg','type':'image/jpeg','data':'AAAA','size':4,'at':'2026-11-24'},
   B+'/users/u1/audit/a1':{'at':{'__ts':1764000000000},'by':'u1','dk':'2026-11-25','action':'in','before':None,'after':{'s':[{'i':'07:50','o':None}],'a':None,'n':''}},
   B+'/config/netsuite':{'map':{'work':{'customer':'BIZNET Internal','task':'Standard Time'},'sick':{'customer':'BIZNET Internal','task':'Sick'},'child':{'customer':'BIZNET Internal','task':'Child Sick'},'vac':{'customer':'BIZNET Internal','task':'Vacation'}},
     'employees':{'u2':{'nsName':'200 Dana','customer':'','task':''}},'options':[{'customer':'ACME Ltd','task':'Support'}]},
  }
  return d
